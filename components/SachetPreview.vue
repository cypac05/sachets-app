<template>
  <div ref="sheet" class="sachet" :style="sheetStyle">
    <template v-for="(item, index) in items" :key="index">
      <img v-if="item.block.type === 'image'" :src="item.src" alt="Logo" class="sachet-image"
        :style="{ height: `${item.block.size}mm`, marginTop: item.push ? 'auto' : undefined }" @load="measure">
      <div v-else class="sachet-text" :style="textStyle(item.block, item.push)">{{ item.content }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { SachetBlock, SachetModel } from '../config/sachetModels';

// `logo` remplace l'image d'exemple des logos de producteur-rice.
const props = defineProps<{ model: SachetModel; data: Record<string, string>; logo?: string }>();
const emit = defineEmits<{ overflow: [boolean] }>();
const sheet = ref<HTMLElement>();

// Une ligne est masquée si l'une de ses informations manque.
function fill(text: string): string {
  let missing = false;
  const result = text.replace(/\{([a-z_]+)\}/g, (marker, key) => {
    if (!Object.hasOwn(props.data, key)) return marker;
    if (!props.data[key]) missing = true;
    return props.data[key]!;
  });
  return missing ? '' : result;
}

const items = computed(() => {
  let pushed = false;
  return props.model.blocks
    .map(block => ({
      block,
      content: block.type === 'text' ? fill(block.text) : '',
      src: block.source === 'producer' && props.logo ? props.logo : block.src,
    }))
    .filter(({ block, content, src }) => block.visible && (block.type === 'image' ? src : content))
    .map(item => {
      const push = item.block.bottom && !pushed;
      pushed ||= item.block.bottom;
      return { ...item, push };
    });
});

const sheetStyle = computed(() => {
  const { top, right, bottom, left } = props.model.margins;
  return { width: `${props.model.width}mm`, height: `${props.model.height}mm`, padding: `${top}mm ${right}mm ${bottom}mm ${left}mm` };
});

function textStyle(block: SachetBlock, push: boolean) {
  return {
    fontSize: `${block.size}pt`,
    textAlign: block.align,
    fontWeight: block.bold ? 'bold' : 'normal',
    fontStyle: block.italic ? 'italic' : 'normal',
    textTransform: block.uppercase ? 'uppercase' as const : 'none' as const,
    marginTop: push ? 'auto' : undefined,
  };
}

function measure() {
  nextTick(() => {
    const element = sheet.value;
    if (element) emit('overflow', element.scrollHeight > element.clientHeight + 1);
  });
}
onMounted(measure);
watch(() => [props.model, props.data, props.logo], measure, { deep: true });
</script>

<style>
.sachet { box-sizing: border-box; display: flex; flex-direction: column; gap: 1.5mm; overflow: hidden; background: #fff; color: #000; font-family: 'Times New Roman', serif; line-height: 1.2; }
.sachet > * { flex-shrink: 0; }
.sachet-text { white-space: pre-line; overflow-wrap: anywhere; }
.sachet-image { align-self: center; max-width: 100%; object-fit: contain; }
</style>
