import CommunityPost from '../models/CommunityPost.js';
import CommunityComment from '../models/CommunityComment.js';

const getQuery = (req) => req.validatedQuery || req.query || {};

export const listComments = async (req, res, next) => {
  try {
    const post = await CommunityPost.findVisibleRow(req.params.id, req.user.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const q = getQuery(req);
    const page = Number(q.page) || 1;
    const limit = Number(q.limit) || 20;

    const { comments, total } = await CommunityComment.listByPost(req.params.id, req.user.id, {
      page,
      limit
    });

    res.json({
      success: true,
      data: {
        comments,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createComment = async (req, res, next) => {
  try {
    const { body, parent_id } = req.body;
    const result = await CommunityComment.create(req.params.id, req.user.id, {
      body,
      parent_id
    });

    if (result.error === 'POST_NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    if (result.error === 'PARENT_NOT_FOUND') {
      return res.status(400).json({ success: false, message: 'Parent comment not found' });
    }
    if (result.error === 'PARENT_WRONG_POST') {
      return res.status(400).json({ success: false, message: 'Parent comment belongs to another post' });
    }
    if (result.error === 'REPLY_DEPTH') {
      return res.status(400).json({ success: false, message: 'Replies can only be one level deep' });
    }

    res.status(201).json({
      success: true,
      message: 'Comment added',
      data: { comment: result.comment }
    });
  } catch (error) {
    next(error);
  }
};

export const updateComment = async (req, res, next) => {
  try {
    const result = await CommunityComment.update(req.params.id, req.user.id, req.body.body);
    if (result.error === 'NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }
    if (result.error === 'FORBIDDEN') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({
      success: true,
      message: 'Comment updated',
      data: { comment: result.comment }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    const result = await CommunityComment.softDelete(req.params.id, req.user.id);
    if (result.error === 'NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }
    if (result.error === 'FORBIDDEN') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({
      success: true,
      message: 'Comment deleted'
    });
  } catch (error) {
    next(error);
  }
};
