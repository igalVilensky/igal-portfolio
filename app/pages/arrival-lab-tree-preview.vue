<script setup lang="ts">
import TreePreview from '~/arrival-lab/tree/TreePreview.client.vue';
// Flat page file prevents Nuxt from nesting this independent scene inside arrival-lab.vue.
definePageMeta({layout:false,key:'inner-world',path:'/arrival-lab/tree-preview'});
useHead({title:'The Inner World — Tree of Life Preview'});
</script>
<template><ClientOnly><TreePreview/></ClientOnly></template>
