import express from 'express';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Helper to hide stealth Root admins from all non-Root users AND filter latestMessage based on clearedHistory
export const sanitizeChatForUser = (chat, userId, userRole) => {
  if (!chat) return chat;
  const chatObj = typeof chat.toObject === 'function' ? chat.toObject() : { ...chat };

  // Strip stealthRootAdmins from members & adminMembers for everyone except Root users
  const isViewerRoot = userRole === 'Root';
  if (!isViewerRoot && chatObj.isGroup) {
    const stealthSet = new Set(
      (chatObj.stealthRootAdmins || []).map(id => (id?._id || id).toString())
    );
    if (stealthSet.size > 0) {
      if (Array.isArray(chatObj.members)) {
        chatObj.members = chatObj.members.filter(m => !stealthSet.has((m?._id || m).toString()));
      }
      if (Array.isArray(chatObj.adminMembers)) {
        chatObj.adminMembers = chatObj.adminMembers.filter(id => !stealthSet.has((id?._id || id).toString()));
      }
    }
    delete chatObj.stealthRootAdmins;
  }

  // Root user can see all messages, no clearedHistory filtering needed
  if (isViewerRoot) return chatObj;

  if (userId) {
    const clearedEntry = chatObj.clearedHistory?.find(
      entry => entry.user.toString() === userId.toString()
    );
    
    if (clearedEntry && chatObj.latestMessage) {
      const clearedAt = new Date(clearedEntry.clearedAt).getTime();
      const messageCreatedAt = new Date(chatObj.latestMessage.createdAt || chatObj.latestMessage).getTime();
      
      if (messageCreatedAt <= clearedAt) {
        chatObj.latestMessage = null;
      }
    }
  }
  return chatObj;
};

const filterLatestMessage = sanitizeChatForUser;

// Emit sanitized chat_members_updated individually to each member so stealth Root admins are never leaked
export const emitSanitizedGroupUpdate = async (io, chatDoc) => {
  if (!io || !chatDoc) return;
  const rawObj = typeof chatDoc.toObject === 'function' ? chatDoc.toObject() : chatDoc;
  const memberIds = (rawObj.members || []).map(m => (m?._id || m).toString());
  if (memberIds.length === 0) return;

  const memberDocs = await User.find({ _id: { $in: memberIds } }).select('_id role isAdmin').lean();
  const roleMap = new Map(
    memberDocs.map(u => [u._id.toString(), u.role || (u.isAdmin ? 'Root' : 'Regular')])
  );

  for (const memId of memberIds) {
    const role = roleMap.get(memId) || 'Regular';
    const sanitized = sanitizeChatForUser(rawObj, memId, role);
    io.to(`user_${memId}`).emit('chat_members_updated', sanitized);
  }
};

// Get list of chats for the current user
router.get('/', auth, async (req, res) => {
  try {
    const query = {
      members: { $elemMatch: { $eq: req.user._id } },
      hiddenBy: { $ne: req.user._id }
    };

    const chats = await Chat.find(query)
    .populate('members', 'username profilePic status isAdmin role blockedUsers')
    .populate('creator', 'username')
    .populate({
      path: 'latestMessage',
      populate: {
        path: 'sender',
        select: 'username profilePic'
      }
    })
    .sort({ updatedAt: -1 });

    const processedChats = chats.map(chat => filterLatestMessage(chat, req.user._id, req.user.role));
    res.json(processedChats);
  } catch (error) {
    console.error('Fetch Chats Error:', error);
    res.status(500).json({ error: 'Internal server error while fetching chats.' });
  }
});

// Join a chat/group (e.g. for Root user or admin joining a group from Control Center)
router.post('/:chatId/join', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    if (!chat.members.map(m => m.toString()).includes(req.user._id.toString())) {
      chat.members.push(req.user._id);
      await chat.save();
    }

    const fullChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin blockedUsers')
      .populate('creator', 'username')
      .populate({
        path: 'latestMessage',
        populate: { path: 'sender', select: 'username profilePic' }
      });

    return res.json({ chat: fullChat });
  } catch (error) {
    console.error('Join Chat Error:', error);
    return res.status(500).json({ error: 'Failed to join chat.' });
  }
});

// Restore / unhide a group chat box for a current member (e.g., found via search after deleting chat box)
router.post('/:chatId/unhide', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await Chat.findOne({
      _id: chatId,
      members: { $elemMatch: { $eq: req.user._id } }
    });

    if (!chat) {
      return res.status(404).json({ error: 'Group chat not found or you are not a member.' });
    }

    if (chat.hiddenBy && chat.hiddenBy.length > 0) {
      const uid = req.user._id.toString();
      const filtered = chat.hiddenBy.filter(id => id.toString() !== uid);
      if (filtered.length !== chat.hiddenBy.length) {
        chat.hiddenBy = filtered;
        await chat.save();
      }
    }

    const fullChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin blockedUsers')
      .populate('creator', 'username')
      .populate({
        path: 'latestMessage',
        populate: { path: 'sender', select: 'username profilePic' }
      });

    return res.json(filterLatestMessage(fullChat, req.user._id, req.user.role));
  } catch (error) {
    console.error('Unhide Chat Error:', error);
    return res.status(500).json({ error: 'Failed to restore chat.' });
  }
});

// Create or Access a Chat (Direct Message or Group Chat)
router.post('/', auth, async (req, res) => {
  try {
    const { userId, isGroup, name, members, description } = req.body;

    // 1. Group Chat creation
    if (isGroup) {
      if (!name || !members || !Array.isArray(members) || members.length === 0) {
        return res.status(400).json({ error: 'Group name and members are required.' });
      }

      // Add self to group members
      const allMembers = [...new Set([...members, req.user._id.toString()])];

      const groupChat = new Chat({
        name,
        isGroup: true,
        members: allMembers,
        creator: req.user._id,
        adminMembers: [req.user._id]
      });

      await groupChat.save();

      const fullGroupChat = await Chat.findById(groupChat._id)
        .populate('members', 'username profilePic status isAdmin blockedUsers')
        .populate('creator', 'username');

      // Notify all members in real-time
      allMembers.forEach(memId => {
        if (req.io) {
          req.io.to(`user_${memId}`).emit('new_chat', fullGroupChat);
        }
      });

      return res.status(201).json(fullGroupChat);
    }

    // 2. Direct Message creation or lookup (including self chat / message yourself)
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required for a direct chat.' });
    }

    const isSelfChat = userId.toString() === req.user._id.toString();

    // Check if user exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Target user not found.' });
    }

    // Check block list status (only if not self chat)
    if (!isSelfChat) {
      const currentUser = await User.findById(req.user._id);
      if (currentUser && currentUser.blockedUsers && currentUser.blockedUsers.includes(userId)) {
        return res.status(400).json({ error: 'You have blocked this user. Unblock them to start a chat.' });
      }
      if (targetUser && targetUser.blockedUsers && targetUser.blockedUsers.includes(req.user._id.toString())) {
        return res.status(400).json({ error: 'You cannot message this user.' });
      }
    }

    // Find existing direct chat or self chat
    let directChat;
    if (isSelfChat) {
      directChat = await Chat.findOne({
        isGroup: false,
        $or: [
          { members: [req.user._id] },
          { members: [req.user._id, req.user._id] }
        ]
      })
      .populate('members', 'username profilePic status isAdmin blockedUsers')
      .populate('latestMessage');
    } else {
      directChat = await Chat.findOne({
        isGroup: false,
        $and: [
          { members: { $elemMatch: { $eq: req.user._id } } },
          { members: { $elemMatch: { $eq: userId } } },
          { members: { $size: 2 } }
        ]
      })
      .populate('members', 'username profilePic status isAdmin blockedUsers')
      .populate('latestMessage');
    }

    if (directChat) {
      if (directChat.hiddenBy && directChat.hiddenBy.length > 0) {
        directChat.hiddenBy = directChat.hiddenBy.filter(
          id => id.toString() !== req.user._id.toString()
        );
        await directChat.save();
      }
      if (req.io) {
        const targetUserRole = targetUser ? targetUser.role : 'Regular';
        const targetFilteredChat = filterLatestMessage(directChat, userId, targetUserRole);
        req.io.to(`user_${userId}`).emit('new_chat', targetFilteredChat);
      }
      return res.json(filterLatestMessage(directChat, req.user._id, req.user.role));
    }

    // Create new direct chat (or self chat)
    const newChat = new Chat({
      name: isSelfChat ? 'Saved Messages' : 'Direct Message',
      isGroup: false,
      members: isSelfChat ? [req.user._id] : [req.user._id, userId]
    });

    await newChat.save();

    const fullChat = await Chat.findById(newChat._id)
      .populate('members', 'username profilePic status isAdmin blockedUsers');

    if (req.io) {
      req.io.to(`user_${userId}`).emit('new_chat', fullChat);
    }

    res.status(201).json(fullChat);

  } catch (error) {
    console.error('Create Chat Error:', error);
    res.status(500).json({ error: 'Internal server error while creating chat.' });
  }
});

// Get details of a single chat
router.get('/:chatId', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    // Only members of the chat (joined via option or added by others) can open chat details
    const chat = await Chat.findOne({
      _id: chatId,
      members: { $elemMatch: { $eq: req.user._id } }
    })
    .populate('members', 'username profilePic status isAdmin role blockedUsers')
    .populate('creator', 'username')
    .populate({
      path: 'latestMessage',
      populate: {
        path: 'sender',
        select: 'username profilePic'
      }
    });

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found or access denied.' });
    }

    res.json(filterLatestMessage(chat, req.user._id, req.user.role));
  } catch (error) {
    console.error('Fetch Chat Details Error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Fetch messages for a specific chat
router.get('/:chatId/messages', auth, async (req, res) => {
  try {
    const { chatId } = req.params;

    // Check if user is a member of the chat (admins may only inspect non-member direct chats, never unjoined groups)
    const chat = await Chat.findOne({
      _id: chatId,
      $or: [
        { members: { $elemMatch: { $eq: req.user._id } } },
        ...(req.user.isAdmin ? [{ isGroup: false }] : [])
      ]
    });

    if (!chat) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this chat.' });
    }

    const clearedEntry = chat.clearedHistory?.find(
      entry => entry.user.toString() === req.user._id.toString()
    );
    const clearedAt = clearedEntry ? clearedEntry.clearedAt : null;

    let query = { chat: chatId };
    if (clearedAt && req.user.role !== 'Root') {
      query.createdAt = { $gt: clearedAt };
    }

    // Paginated newest-first: ?limit=<1-200> (default 100) and ?before=<ISO date of the oldest loaded message>.
    // The page is returned oldest-to-newest; X-Has-More tells the client whether older messages remain.
    const requestedLimit = parseInt(req.query.limit, 10);
    const limit = Math.min(200, Math.max(1, isFinite(requestedLimit) ? requestedLimit : 100));
    if (req.query.before) {
      const beforeDate = new Date(String(req.query.before));
      if (isNaN(beforeDate.getTime())) {
        return res.status(400).json({ error: 'Invalid "before" cursor.' });
      }
      query.createdAt = { ...(query.createdAt || {}), $lt: beforeDate };
    }

    const page = await Message.find(query)
      .populate('sender', 'username profilePic status')
      .populate({
        path: 'replyTo',
        populate: { path: 'sender', select: 'username' }
      })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1);

    const hasMore = page.length > limit;
    const messages = (hasMore ? page.slice(0, limit) : page).reverse();

    res.setHeader('X-Has-More', hasMore ? '1' : '0');
    res.json(messages);
  } catch (error) {
    console.error('Fetch Messages Error:', error);
    res.status(500).json({ error: 'Internal server error while fetching messages.' });
  }
});

// Add member to group chat
router.post('/:chatId/add', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { userId } = req.body;

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    if (!chat.isGroup) {
      return res.status(400).json({ error: 'Cannot add members to a direct chat.' });
    }

    // Only creator or admin members can add members
    const requesterId = req.user._id.toString();
    const isAdmin = chat.adminMembers.some(id => id.toString() === requesterId) || chat.creator.toString() === requesterId;
    if (!isAdmin) {
      return res.status(403).json({ error: 'Access denied. Only group admins can add members.' });
    }

    const targetIdStr = String(userId);
    const inMembers = chat.members.some(m => m.toString() === targetIdStr);
    const inStealth = (chat.stealthRootAdmins || []).some(s => s.toString() === targetIdStr);

    if (inMembers && !inStealth) {
      return res.status(400).json({ error: 'User is already a member of this group.' });
    }

    if (inStealth) {
      // Root was previously in stealth mode; adding via regular process promotes Root to a visible member!
      chat.stealthRootAdmins = (chat.stealthRootAdmins || []).filter(s => s.toString() !== targetIdStr);
      if (!inMembers) {
        chat.members.push(userId);
      }
    } else {
      chat.members.push(userId);
    }
    await chat.save();

    const updatedChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin role blockedUsers')
      .populate('creator', 'username');

    // Notify newly added user & existing group members in real-time with sanitized payloads
    if (req.io) {
      const addedUser = await User.findById(userId).select('role isAdmin').lean();
      const addedUserRole = addedUser?.role || (addedUser?.isAdmin ? 'Root' : 'Regular');
      req.io.to(`user_${targetIdStr}`).emit('new_chat', sanitizeChatForUser(updatedChat, targetIdStr, addedUserRole));
      await emitSanitizedGroupUpdate(req.io, updatedChat);
    }

    res.json(sanitizeChatForUser(updatedChat, req.user._id, req.user.role));
  } catch (error) {
    console.error('Add Member Error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Remove member from group chat
router.post('/:chatId/remove', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { userId } = req.body;

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    if (!chat.isGroup) {
      return res.status(400).json({ error: 'Cannot remove members from a direct chat.' });
    }

    // Only creator or admin members can remove members
    const requesterId = req.user._id.toString();
    const isAdmin = chat.adminMembers.some(id => id.toString() === requesterId) || chat.creator.toString() === requesterId;
    if (!isAdmin) {
      return res.status(403).json({ error: 'Access denied. Only group admins can remove members.' });
    }

    // Cannot remove the group creator
    if (chat.creator.toString() === userId) {
      return res.status(400).json({ error: 'Cannot remove the group creator.' });
    }

    // Non-Root users cannot see or remove stealth Root admins
    const isTargetStealth = (chat.stealthRootAdmins || []).some(s => s.toString() === String(userId));
    if (isTargetStealth && req.user.role !== 'Root') {
      return res.status(400).json({ error: 'User is not a member of this group.' });
    }

    if (!chat.members.some(m => m.toString() === String(userId))) {
      return res.status(400).json({ error: 'User is not a member of this group.' });
    }

    // Remove user from members, adminMembers, and stealthRootAdmins
    chat.members = chat.members.filter(m => m.toString() !== String(userId));
    chat.adminMembers = chat.adminMembers.filter(m => m.toString() !== String(userId));
    chat.stealthRootAdmins = (chat.stealthRootAdmins || []).filter(s => s.toString() !== String(userId));

    await chat.save();

    const updatedChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin role blockedUsers')
      .populate('creator', 'username');

    // Notify the removed user & remaining group members in real-time
    if (req.io) {
      req.io.to(`user_${userId}`).emit('chat_deleted', { chatId });
      await emitSanitizedGroupUpdate(req.io, updatedChat);
    }

    res.json(sanitizeChatForUser(updatedChat, req.user._id, req.user.role));
  } catch (error) {
    console.error('Remove Member Error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Leave group chat
router.post('/:chatId/leave', auth, async (req, res) => {
  try {
    const { chatId } = req.params;

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    if (!chat.isGroup) {
      return res.status(400).json({ error: 'Cannot leave a direct chat.' });
    }

    const leaverId = req.user._id.toString();

    // Remove self from members, adminMembers, and stealthRootAdmins
    chat.members = chat.members.filter(m => m.toString() !== leaverId);
    chat.adminMembers = chat.adminMembers.filter(m => m.toString() !== leaverId);
    chat.stealthRootAdmins = (chat.stealthRootAdmins || []).filter(s => s.toString() !== leaverId);

    const stealthSet = new Set((chat.stealthRootAdmins || []).map(s => s.toString()));
    const visibleRemainingMembers = chat.members.filter(m => !stealthSet.has(m.toString()));

    // Delete group if no visible regular members remain
    if (visibleRemainingMembers.length === 0) {
      const remainingIds = chat.members.map(m => m.toString());
      await Chat.findByIdAndDelete(chatId);
      await Message.deleteMany({ chat: chatId });
      if (req.io) {
        remainingIds.forEach(uid => req.io.to(`user_${uid}`).emit('chat_deleted', { chatId }));
      }
      return res.json({ message: 'Group deleted because no members remain.' });
    }

    // If creator left, assign a new visible regular member as creator (never expose a stealth Root admin!)
    if (chat.creator && chat.creator.toString() === leaverId) {
      const nextCreator = visibleRemainingMembers[0];
      chat.creator = nextCreator;
      if (!chat.adminMembers.some(id => id.toString() === nextCreator.toString())) {
        chat.adminMembers.push(nextCreator);
      }
    }

    await chat.save();

    if (req.io) {
      const updatedChat = await Chat.findById(chatId)
        .populate('members', 'username profilePic status isAdmin role blockedUsers')
        .populate('creator', 'username');
      await emitSanitizedGroupUpdate(req.io, updatedChat);
    }

    res.json({ message: 'You have left the group chat.' });
  } catch (error) {
    console.error('Leave Group Error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Clear Chat History (Delete all messages in a chat)
router.delete('/:chatId/history', auth, async (req, res) => {
  try {
    const { chatId } = req.params;

    // Check if chat exists and if user is a member
    const chat = await Chat.findOne({
      _id: chatId,
      members: { $elemMatch: { $eq: req.user._id } }
    });

    if (!chat) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this chat.' });
    }

    // If the clearing user is the Root user, permanently delete history for everyone!
    if (req.user.role === 'Root') {
      await Message.deleteMany({ chat: chatId });
      
      // Clear latestMessage reference and clearedHistory in Chat
      chat.latestMessage = null;
      chat.clearedHistory = [];
      if (chat.syncPlay) {
        chat.syncPlay.history = [];
      }
      await chat.save();

      // Notify all members via socket to clear their UI messages and SyncPlay history
      if (req.io) {
        chat.members.forEach(memberId => {
          req.io.to(`user_${memberId.toString()}`).emit('chat_history_cleared', { chatId });
        });
        req.io.to(chatId).emit('sync_play_broadcast', {
          chatId,
          videoId: chat.syncPlay?.videoId || '',
          videoTitle: chat.syncPlay?.videoTitle || '',
          videoUrl: chat.syncPlay?.videoUrl || '',
          downloadStatus: chat.syncPlay?.downloadStatus || 'idle',
          downloadProgress: chat.syncPlay?.downloadProgress || 0,
          downloadError: chat.syncPlay?.downloadError || '',
          action: 'clear_history',
          currentTime: chat.syncPlay?.currentTime || 0,
          isPlaying: chat.syncPlay?.isPlaying || false,
          senderId: req.user._id,
          senderName: req.user.username,
          history: []
        });
      }
      return res.json({ message: 'Chat history deleted permanently from database.' });
    }

    // Add user history clear entry
    if (!chat.clearedHistory) {
      chat.clearedHistory = [];
    }
    const clearedIndex = chat.clearedHistory.findIndex(
      entry => entry.user.toString() === req.user._id.toString()
    );
    if (clearedIndex > -1) {
      chat.clearedHistory[clearedIndex].clearedAt = new Date();
    } else {
      chat.clearedHistory.push({
        user: req.user._id,
        clearedAt: new Date()
      });
    }
    if (chat.syncPlay) {
      chat.syncPlay.history = [];
    }
    await chat.save();

    // Notify only the clearing user via socket to clear their UI messages
    if (req.io) {
      req.io.to(`user_${req.user._id.toString()}`).emit('chat_history_cleared', { chatId });
      req.io.to(chatId).emit('sync_play_broadcast', {
        chatId,
        videoId: chat.syncPlay?.videoId || '',
        videoTitle: chat.syncPlay?.videoTitle || '',
        videoUrl: chat.syncPlay?.videoUrl || '',
        downloadStatus: chat.syncPlay?.downloadStatus || 'idle',
        downloadProgress: chat.syncPlay?.downloadProgress || 0,
        downloadError: chat.syncPlay?.downloadError || '',
        action: 'clear_history',
        currentTime: chat.syncPlay?.currentTime || 0,
        isPlaying: chat.syncPlay?.isPlaying || false,
        senderId: req.user._id,
        senderName: req.user.username,
        history: []
      });
    }

    res.json({ message: 'Chat history cleared successfully.' });
  } catch (error) {
    console.error('Clear Chat History Error:', error);
    res.status(500).json({ error: 'Internal server error while clearing chat history.' });
  }
});

// Update group settings (group name and group photo)
router.post('/:chatId/update', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { name, groupPic } = req.body;

    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    if (!chat.isGroup) {
      return res.status(400).json({ error: 'Cannot update settings of a direct chat.' });
    }

    // Only creator or admin members can update group settings
    const requesterId = req.user._id.toString();
    const isAdmin = chat.adminMembers.some(id => id.toString() === requesterId) || chat.creator.toString() === requesterId;
    if (!isAdmin) {
      return res.status(403).json({ error: 'Access denied. Only group admins can update group settings.' });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ error: 'Group name cannot be empty.' });
      }
      chat.name = name.trim();
    }

    if (groupPic !== undefined) {
      chat.groupPic = groupPic;
    }

    await chat.save();

    const updatedChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin role blockedUsers')
      .populate('creator', 'username');

    // Notify each member individually with sanitized group payload so stealth Root admins stay hidden
    if (req.io) {
      await emitSanitizedGroupUpdate(req.io, updatedChat);
    }

    res.json(sanitizeChatForUser(updatedChat, req.user._id, req.user.role));
  } catch (error) {
    console.error('Update Group Error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Delete Chat Box / Conversation
router.delete('/:chatId', auth, async (req, res) => {
  try {
    const { chatId } = req.params;

    // Check if chat exists and if user is a member
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    if (chat.isGroup) {
      return res.status(400).json({ error: 'Deleting chat box is disabled for group chats. Use Leave Group instead.' });
    }

    if (!chat.members.some(m => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this chat.' });
    }

    // If the deleting user is the Root user, permanently delete the conversation and all messages from the database!
    if (req.user.role === 'Root') {
      const members = chat.members;
      await Message.deleteMany({ chat: chatId });
      await Chat.findByIdAndDelete(chatId);

      // Notify all members via socket that the chat was deleted
      if (req.io) {
        members.forEach(memberId => {
          req.io.to(`user_${memberId.toString()}`).emit('chat_deleted', { chatId });
        });
      }
      return res.json({ message: 'Conversation deleted permanently from database.' });
    }

    // Soft-delete/hide the chat box for the current user
    if (!chat.hiddenBy) {
      chat.hiddenBy = [];
    }
    if (!chat.hiddenBy.includes(req.user._id)) {
      chat.hiddenBy.push(req.user._id);
    }

    // Automatically soft-clear history for this user as well
    if (!chat.clearedHistory) {
      chat.clearedHistory = [];
    }
    const clearedIndex = chat.clearedHistory.findIndex(
      entry => entry.user.toString() === req.user._id.toString()
    );
    if (clearedIndex > -1) {
      chat.clearedHistory[clearedIndex].clearedAt = new Date();
    } else {
      chat.clearedHistory.push({
        user: req.user._id,
        clearedAt: new Date()
      });
    }

    await chat.save();

    // Notify the user who deleted/hid the chat box
    if (req.io) {
      req.io.to(`user_${req.user._id}`).emit('chat_deleted', { chatId });
    }

    return res.json({ message: 'Chat removed successfully.' });
  } catch (error) {
    console.error('Delete Chat Error:', error);
    res.status(500).json({ error: 'Internal server error while deleting chat.' });
  }
});

// Mute a chat
router.post('/:chatId/mute', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }
    if (!chat.members.includes(req.user._id.toString()) && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this chat.' });
    }
    if (!chat.mutedBy) {
      chat.mutedBy = [];
    }
    if (!chat.mutedBy.includes(req.user._id.toString())) {
      chat.mutedBy.push(req.user._id.toString());
      await chat.save();
    }

    const updatedChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin role blockedUsers')
      .populate('creator', 'username');

    const sanitizedForCaller = sanitizeChatForUser(updatedChat, req.user._id, req.user.role);

    // Notify member via socket to update mute state
    if (req.io) {
      req.io.to(`user_${req.user._id.toString()}`).emit('chat_members_updated', sanitizedForCaller);
    }

    return res.json({ message: 'Chat muted successfully.', isMuted: true, chat: sanitizedForCaller });
  } catch (error) {
    console.error('Mute Chat Error:', error);
    res.status(500).json({ error: 'Internal server error while muting chat.' });
  }
});

// Unmute a chat
router.post('/:chatId/unmute', auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }
    if (!chat.members.some(m => m.toString() === req.user._id.toString()) && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this chat.' });
    }
    if (chat.mutedBy) {
      chat.mutedBy = chat.mutedBy.filter(id => id.toString() !== req.user._id.toString());
      await chat.save();
    }

    const updatedChat = await Chat.findById(chatId)
      .populate('members', 'username profilePic status isAdmin role blockedUsers')
      .populate('creator', 'username');

    const sanitizedForCaller = sanitizeChatForUser(updatedChat, req.user._id, req.user.role);

    // Notify member via socket to update mute state
    if (req.io) {
      req.io.to(`user_${req.user._id.toString()}`).emit('chat_members_updated', sanitizedForCaller);
    }

    return res.json({ message: 'Chat unmuted successfully.', isMuted: false, chat: sanitizedForCaller });
  } catch (error) {
    console.error('Unmute Chat Error:', error);
    res.status(500).json({ error: 'Internal server error while unmuting chat.' });
  }
});

export default router;

