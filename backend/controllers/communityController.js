import Recipe from '../models/Recipe.js';
import CommunityPost from '../models/CommunityPost.js';
import { normalizeRecipePayload } from '../utils/recipePayload.js';
import { buildRecipeSnapshot, snapshotToRecipePayload } from '../utils/recipeSnapshot.js';

const getQuery = (req) => req.validatedQuery || req.query || {};

export const getFeed = async (req, res, next) => {
  try {
    const q = getQuery(req);
    const page = Number(q.page) || 1;
    const limit = Number(q.limit) || 9;

    const { posts, total } = await CommunityPost.findFeed(req.user.id, {
      tab: q.tab || 'discover',
      search: q.search,
      cuisine_type: q.cuisine_type,
      difficulty: q.difficulty,
      dietary_tag: q.dietary_tag,
      max_total_time: q.max_total_time,
      sort: q.sort || 'recent',
      page,
      limit
    });

    res.json({
      success: true,
      data: {
        posts,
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

export const createPost = async (req, res, next) => {
  try {
    const { recipe_id, caption, body, tags = [], visibility = 'public' } = req.body;

    const recipe = await Recipe.findById(recipe_id, req.user.id);
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: 'Recipe not found'
      });
    }

    const snapshot = buildRecipeSnapshot(recipe);
    const post = await CommunityPost.create(req.user.id, {
      recipe_id,
      caption,
      body,
      tags,
      visibility,
      snapshot
    });

    res.status(201).json({
      success: true,
      message: 'Recipe shared to community',
      data: { post: { id: post.id } }
    });
  } catch (error) {
    next(error);
  }
};

export const getPostById = async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id, req.user.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    res.json({
      success: true,
      data: { post }
    });
  } catch (error) {
    next(error);
  }
};

export const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const rawPost = await CommunityPost.findRawById(id);
    if (!rawPost) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    if (rawPost.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const { caption, body, tags, visibility, refresh_snapshot } = req.body;
    const fields = {};
    if (caption !== undefined) fields.caption = caption;
    if (body !== undefined) fields.body = body;
    if (tags !== undefined) fields.tags = tags;
    if (visibility !== undefined) fields.visibility = visibility;

    if (refresh_snapshot === true) {
      if (!rawPost.recipe_id) {
        return res.status(400).json({
          success: false,
          message: 'Original recipe no longer exists'
        });
      }
      const recipe = await Recipe.findById(rawPost.recipe_id, req.user.id);
      if (!recipe) {
        return res.status(400).json({
          success: false,
          message: 'Original recipe no longer exists'
        });
      }
      fields.snapshot = buildRecipeSnapshot(recipe);
    }

    if (Object.keys(fields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No changes provided'
      });
    }

    const updated = await CommunityPost.update(id, req.user.id, fields);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const post = await CommunityPost.findById(id, req.user.id);

    res.json({
      success: true,
      message: 'Post updated',
      data: { post }
    });
  } catch (error) {
    next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const rawPost = await CommunityPost.findRawById(id);
    if (!rawPost) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    if (rawPost.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    await CommunityPost.softDelete(id, req.user.id);

    res.json({
      success: true,
      message: 'Post deleted'
    });
  } catch (error) {
    next(error);
  }
};

export const likePost = async (req, res, next) => {
  try {
    const result = await CommunityPost.toggleLike(req.params.id, req.user.id);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    res.json({
      success: true,
      data: { liked: result.liked, likes_count: result.likes_count }
    });
  } catch (error) {
    next(error);
  }
};

export const savePost = async (req, res, next) => {
  try {
    const result = await CommunityPost.toggleSave(req.params.id, req.user.id);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    res.json({
      success: true,
      data: { saved: result.saved, saves_count: result.saves_count }
    });
  } catch (error) {
    next(error);
  }
};

export const importPost = async (req, res, next) => {
  try {
    const post = await CommunityPost.findVisibleRow(req.params.id, req.user.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const normalized = normalizeRecipePayload(snapshotToRecipePayload(post.snapshot || {}));
    if (!normalized.name) {
      return res.status(400).json({
        success: false,
        message: 'Post snapshot is missing recipe data'
      });
    }

    const recipe = await Recipe.create(req.user.id, normalized);

    res.status(201).json({
      success: true,
      message: 'Recipe saved to your collection',
      data: { recipe }
    });
  } catch (error) {
    next(error);
  }
};
