<template>
	<div class="commentElement">
		<profile-banner :profileInfo="commentInfo.author" :secondaryText="sentDate" class="profileBanner"></profile-banner>
		<p v-if="showContent" v-html="content"></p>
		<template v-if="showContent">
			<div class="comment-actions">
				<img src="/assets/svg/reply_black_24dp.svg" class="comment-action basicIcon" title="Reply to this comment" v-if="canReply" :style="{ display: actionDisplayStyle }" @click="replyToComment">
				<img src="/assets/svg/edit_black_24dp.svg" class="comment-action basicIcon" title="Edit this comment" v-if="hasOwnershipPermissions" :style="{ display: actionDisplayStyle }" @click="beginEditComment">
				<img src="/assets/svg/delete_black_24dp.svg" class="comment-action basicIcon" title="Delete this comment" v-if="hasOwnershipPermissions" :style="{ display: actionDisplayStyle }" @click="deleteComment">
			</div>
		</template>
		<template v-if="$store.state.loggedInAccount && !$store.state.loggedInAccount.isSuspended && showEditingContent">
			<div v-if="replyingComment" class="spacer"></div>
			<textarea class="basicTextarea commentBox" :placeholder="editingComment ? 'Edit your comment' : 'Write a reply..'" v-model.trim="commentInput" :maxlength="COMMENT_MAX_LENGTH" :class="{ disabled: sendingComment }"></textarea>
			<div class="editingButtons">
				<button-with-icon 
					:icon="editingComment ? '/assets/svg/check_black_24dp.svg' : '/assets/svg/comment_black_24dp.svg'" 
					class="commentButton" 
					:class="{ disabled: !canComment || sendingComment }" 
					@click="editOrReplyComment">{{ editingComment ? "Save Changes" : "Comment" }}
				</button-with-icon>
				<button-with-icon icon="/assets/svg/close_black_24dp.svg" class="editCancelButton" :class="{ disabled: sendingComment }" @click="editingComment = false; replyingComment = false;">Cancel</button-with-icon>
			</div>
		</template>
	</div>
	<div v-if="props.commentInfo.children && props.commentInfo.children.length > 0" class="comment-thread">
		<comment-element v-for="childComment in props.commentInfo.children" :key="childComment.id" :commentInfo="childComment" :parentCommentInfo="props.commentInfo.children.find(c => c.id === childComment.parent)" @change="(comments) => emit('change', comments)" />
	</div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import { CommentInfo, CommentInfoView } from '../../../shared/types';
import { Util } from '../../ts/util';
import { useStore } from '../../ts/store';
import ProfileBanner from './ProfileBanner.vue';
import ButtonWithIcon from '../components/ButtonWithIcon.vue';
import { COMMENT_MAX_LENGTH } from '../../../shared/constants';

const props = defineProps<{
	commentInfo?: CommentInfoView
	parentCommentInfo?: CommentInfoView
}>();

const emit = defineEmits<{
	change: [comments: CommentInfo[]],
}>();

const store = useStore();

/** Formats the date the comment was sent. */
const sentDate = computed(() => {
	let date = new Date(props.commentInfo.time);
	let hours = ('00' + date.getHours()).slice(-2);
	let minutes = ('00' + date.getMinutes()).slice(-2);
	let format = `on ${Util.formatDate(date)} at ${hours}:${minutes}`;

		if (props.parentCommentInfo?.parent) {
		// Since this is more than level 1 hierarchy comment, show "replying to text"
		format = `\n Replied to ${props.parentCommentInfo.author.username} ` + format;
	}

	if (props.commentInfo.editTime) {
		let date = new Date(props.commentInfo.editTime);
		let hours = ('00' + date.getHours()).slice(-2);
		let minutes = ('00' + date.getMinutes()).slice(-2);
		format += ` - last edited on ${Util.formatDate(date)} at ${hours}:${minutes}`;
	}

	return format;
});
const hasOwnershipPermissions = computed(() => {
	return props.commentInfo.author.id === store.state.loggedInAccount?.id || store.state.loggedInAccount?.isModerator;
});
const canReply = computed(() => {
	return store.state.loggedInAccount;
});
const actionDisplayStyle = computed(() => {
	return Util.deviceSupportsHover()? '' : 'block';
});
const content = computed(() => {
	return Util.linkify(props.commentInfo.content);
});

const editingComment = ref(false);
const replyingComment = ref(false);
const sendingComment = ref(false);
const commentInput = ref(props.commentInfo.content);
const canComment = computed(() => {
	return !!commentInput.value;
});

const showContent = computed(() => {
	return !editingComment.value || replyingComment.value;
});

const showEditingContent = computed(() => {
	return editingComment.value || replyingComment.value;
});


const deleteComment = async () => {
	if (!confirm("Are you sure you want to delete this comment?")) return;

	let response = await fetch(`/api/comment/${props.commentInfo.id}/delete`, {
		method: 'DELETE'
	});
	let json = await response.json();

	// Reload all of the comments
	emit("change", json);
};

const editOrReplyComment = async () => {
	sendingComment.value = true;

	// Edit the comment to the server
	let response: Response = null;

	if (editingComment.value) {
		response = await fetch(`/api/comment/${props.commentInfo.id}`, {
			method: 'PATCH',
			body: JSON.stringify({
				content: commentInput.value
			}),
			headers: {
				'Content-Type': 'application/json'
			}
		});

		if (!response.ok) {
			// The comment input stays filled, so nothing typed is lost
			alert(response.status === 429 ? "You're commenting too quickly. Please try again later." : "Your comment couldn't be posted.");
			sendingComment.value = false;
			return;
		}
	}

	if (replyingComment.value) {
		response = await fetch(`/api/comment/${props.commentInfo.id}/reply`, {
			method: 'POST',
			body: JSON.stringify({
				content: commentInput.value
			}),
			headers: {
				'Content-Type': 'application/json'
			}
		});

		if (!response.ok) {
			// The comment input stays filled, so nothing typed is lost
			alert(response.status === 429 ? "You're commenting too quickly. Please try again later." : "Your comment couldn't be posted.");
			sendingComment.value = false;
			return;
		}
	}

	let json = await response.json() as CommentInfo[];

	// Reload all of the comments
	emit("change", json);
	editingComment.value = false;
	replyingComment.value = false;
	sendingComment.value = false;
};

const beginEditComment = () => {
	commentInput.value = props.commentInfo.content;
	editingComment.value = true;
	replyingComment.value = false;
}

const replyToComment = () => {
	commentInput.value = "";
	editingComment.value = false;
	replyingComment.value = true;
};

</script>

<style scoped>
.spacer {
	height: 10px;
}

.commentElement {
	margin-bottom: 20px;
	position: relative;
}

.profileBanner {
	width: 420px;
}

p {
	margin: 0;
	margin-top: 5px;
	white-space: pre-wrap;
	overflow-wrap: break-word;
}

.commentElement:hover .edit {
	display: block;
}

.commentBox {
	width: 100%;
}

.comment-actions {
	position: absolute;
	top: 0px;
	right: 0px;
	padding: 5px;
	cursor: pointer;
	display: none;
}

.comment-action {
	opacity: 0.25 !important;
}

.comment-action:hover {
	opacity: 0.75 !important;
}

.commentElement:hover .comment-actions {
	display: block;
}

.editingButtons {
	display: flex;
	margin-top: 10px;
}

.editingButtons > div {
	width: 200px;
	margin-right: 10px;
}

.editingButtons > div:nth-child(2) {
	width: 120px;
}

.comment-thread {
	border-left: 2px solid var(--background-2);
	padding-left: 30px;
}
</style>