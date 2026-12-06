<template>
	<div class="commentElement">
		<profile-banner :profileInfo="commentInfo.author" :secondaryText="sentDate" class="profileBanner"></profile-banner>
		<template v-if="$store.state.loggedInAccount && !$store.state.loggedInAccount.isSuspended && editingComment">
			<textarea class="basicTextarea commentBox" placeholder="Edit your comment" v-model.trim="commentInput" :maxlength="COMMENT_MAX_LENGTH" :class="{ disabled: sendingComment }"></textarea>
			<button-with-icon icon="/assets/svg/comment_black_24dp.svg" class="commentButton" :class="{ disabled: !canComment || sendingComment }" @click="editComment">Edit Comment</button-with-icon>
		</template>
		<template v-else>
			<p v-html="content"></p>
			<div class="comment-actions">
				<img src="/assets/svg/edit_black_24dp.svg" class="comment-action basicIcon" title="Edit this comment" v-if="hasOwnershipPermissions" :style="{ display: actionDisplayStyle }" @click="editingComment = true">
				<img src="/assets/svg/delete_black_24dp.svg" class="comment-action basicIcon" title="Delete this comment" v-if="hasOwnershipPermissions" :style="{ display: actionDisplayStyle }" @click="$emit('delete')">
			</div>
		</template>
	</div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import { CommentInfo } from '../../../shared/types';
import { Util } from '../../ts/util';
import { useStore } from '../../ts/store';
import ProfileBanner from './ProfileBanner.vue';
import ButtonWithIcon from '../components/ButtonWithIcon.vue';
import { COMMENT_MAX_LENGTH } from '../../../shared/constants';

const props = defineProps<{
	commentInfo?: CommentInfo
}>();

const emit = defineEmits<{
	delete: [],
	edit: [comments: CommentInfo[]]
}>();

const store = useStore();

/** Formats the date the comment was sent. */
const sentDate = computed(() => {
	let date = new Date(props.commentInfo.time);
	let hours = ('00' + date.getHours()).slice(-2);
	let minutes = ('00' + date.getMinutes()).slice(-2);
	let format = `on ${Util.formatDate(date)} at ${hours}:${minutes}`;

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
const actionDisplayStyle = computed(() => {
	return Util.deviceSupportsHover()? '' : 'block';
});
const content = computed(() => {
	return Util.linkify(props.commentInfo.content);
});

const editingComment = ref(false);
const sendingComment = ref(false);
const commentInput = ref(props.commentInfo.content);
const canComment = computed(() => {
	return !!commentInput.value;
});

const editComment = async () => {
	sendingComment.value = true;

	// Edit the comment to the server
	let response = await fetch(`/api/comment/${props.commentInfo.id}`, {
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

	let json = await response.json() as CommentInfo[];

	// Reload all of the comments
	emit("edit", json);
	editingComment.value = false;
	sendingComment.value = false;
};

</script>

<style scoped>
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

.commentButton {
	width: 200px;
	margin-top: 10px;
	margin-bottom: 20px;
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
</style>