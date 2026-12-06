import { z } from 'zod';
import { authorize, isSuspended } from "../account";
import { CommentDoc, getCommentInfosForLevel } from "../comment";
import { db, keyValue } from "../globals";
import { app } from "../server";
import { COMMENT_MAX_LENGTH } from "../../../shared/constants";
import { MINUTE, rateLimitRequest } from "../rate_limiter";
import { validate } from './api';

const commentSchema = z.object({
	content: z.string().trim().min(1).max(COMMENT_MAX_LENGTH)
});

export const initCommentApi = () => {
	// Delete a comment
	app.delete('/api/comment/:commentId/delete', async (req, res) => {
		let { doc } = await authorize(req);
		if (!doc) {
			res.status(401).send("401\nInvalid token.");
			return;
		}

		if (isSuspended(doc)) {
			res.status(403).send("403\nAccount is suspended.");
			return;
		}

		let commentDoc = await db.comments.findOneAsync({ _id: Number(req.params.commentId) }) as CommentDoc;
		if (!commentDoc) {
			res.status(400).end();
			return;
		}

		// Ensure the one deleting it has permission to do so
		if (commentDoc.author !== doc._id && !doc.moderator) {
			res.status(403).end();
			return;
		}

		await db.comments.removeAsync({ _id: commentDoc._id }, {});

		// Send back a list of all comments for this level.
		// NOTE! Adjust this for when there's gonna be comment for more than just levels.
		res.send(await getCommentInfosForLevel(commentDoc.for));
	});

	// Edit a comment
	app.patch('/api/comment/:commentId', async (req, res) => {
		let { doc } = await authorize(req);
		if (!doc) {
			res.status(401).send("401\nInvalid token.");
			return;
		}

		if (isSuspended(doc)) {
			res.status(403).send("403\nAccount is suspended.");
			return;
		}

		let q = validate(commentSchema, req.body, res);
		if (!q) return;

		if (!rateLimitRequest(res, `comment:account:${doc._id}`, 30, 10 * MINUTE)) return;

		let commentDoc = await db.comments.findOneAsync({ _id: Number(req.params.commentId) }) as CommentDoc;
		if (!commentDoc) {
			res.status(400).end();
			return;
		}

		// Ensure the one editing it has permission to do so
		if (commentDoc.author !== doc._id && !doc.moderator) {
			res.status(403).end();
			return;
		}

		await db.comments.updateAsync({ _id: commentDoc._id }, { $set: { content: q.content, editTime: Date.now() } });

		// Send back a list of all comments for this level.
		res.send(await getCommentInfosForLevel(commentDoc.for));
	});

	// Reply to comment
	app.post('/api/comment/:commentId/reply', async (req, res) => {
		let { doc } = await authorize(req);
		if (!doc) {
			res.status(401).send("401\nInvalid token.");
			return;
		}

		if (isSuspended(doc)) {
			res.status(403).send("403\nAccount is suspended.");
			return;
		}

		let q = validate(commentSchema, req.body, res);
		if (!q) return;

		if (!rateLimitRequest(res, `comment:account:${doc._id}`, 30, 10 * MINUTE)) return;

		let commentDoc = await db.comments.findOneAsync({ _id: Number(req.params.commentId) }) as CommentDoc;
		if (!commentDoc) {
			res.status(400).end();
			return;
		}

		let id = keyValue.get('commentId');
		keyValue.set('commentId', id + 1);

		let comment: CommentDoc = {
			_id: id,
			parent: commentDoc._id,
			for: commentDoc.for,
			forType: 'level',
			author: doc._id,
			time: Date.now(),
			content: q.content
		};
		await db.comments.insertAsync(comment);

		// Send back a list of all comments for this level.
		res.send(await getCommentInfosForLevel(commentDoc.for));
	});
};