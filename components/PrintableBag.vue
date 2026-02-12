<template>
  <div ref="printContent" class="print-template">
    <div v-if="bag" class="print-layout">
      <div class="debug" style="display: none">
        ID Variété: {{ bag.selection_de_la_variete }} Nom:
        {{ getVarieteName(bag.selection_de_la_variete) }}
      </div>
      <div class="print-header">
        <img
          v-if="getProducteurLogo && getProducteurLogo(bag.producteur) !== '/logo.png'"
          :src="getProducteurLogo(bag.producteur)"
          alt="Logo producteur"
          class="producer-logo"
          @error="handleImageError"
        />
        <img
          v-else
          src="/logo.png"
          alt="Graine des Montagnes"
          class="print-logo"
        />
        <h1 class="print-title adaptive-title">
          {{ getVarieteName(bag.selection_de_la_variete?.toString()) }}
        </h1>

        <div class="print-subtitle-container">
          <h2 class="print-subtitle adaptive-subtitle">
            <template v-if="getEspeceName">{{ getEspeceName(bag.selection_de_la_variete.toString()) }} - </template>{{ getFamilleName(bag.selection_de_la_variete.toString()) }}
          </h2>
        </div>
      </div>
      <div class="print-weight">
        Poids :
        {{ getPoidsParSachet(bag.selection_de_la_variete.toString()) }}
        g net
      </div>

      <div
        class="text-[10px] leading-3"
        v-if="getDescription(bag.selection_de_la_variete)"
      >
        {{ getDescription(bag.selection_de_la_variete) }}
      </div>

      <div class="print-info">
        <div>N° de lot: {{ bag.id }}</div>
        <div>
          Graines produites par
          {{ getProducteurName(bag.producteur) }}
        </div>
        <div>
          Certifié {{ getProducteurCertification(bag.producteur) }} - Récolte
          {{ bag.annee_lot }}
        </div>
        <div v-if="bag.date_test && bag.TG">
          Taux de germination au {{ bag.date_test }} : {{ bag.TG }} %
        </div>
      </div>

      <div class="print-footer">
        <div v-if="bag.bas_sachet_essai" v-html="bag.bas_sachet_essai" class="print-bas-sachet text-xs"></div>
        <div v-else>
          <div class="print-website">
            Si vous souhaitez faire vos graines :
            <strong>grainedesmontagnes.org</strong>
          </div>
          <div class="print-disclaimer text-xs">
            Nos graines sont issues d'une gestion collective de la biodiversité
            cultivée en tant que commun. Elles sont libres de droits,
            reproductibles et peuvent être échangées.
          </div>
          <div class="print-network text-xs">
            Membre du réseau Semences Paysannes
          </div>
          <div class="print-usage text-xs">
            Graines vendues en vue d'une utilisation non commerciale de la plante
          </div>
        </div>
        <img src="/logo.png" alt="Graine des Montagnes" class="footer-logo" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from 'vue';

const props = defineProps<{
  bag: any;
  getVarieteName: (id: string) => string;
  getPoidsParSachet: (id: string) => string;
  getDescription: (id: string) => string;
  getProducteurName: (id: string) => string;
  getProducteurCertification: (id: string) => string;
  getFamilleName: (id: string) => string;
  getProducteurLogo?: (id: string) => string;
  getEspeceName?: (id: string) => string;
}>();

const printContent = ref(null);

// Gérer les erreurs de chargement d'image
const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  console.log('Logo loading failed, switching to default logo');
  img.src = '/logo.png';
  img.alt = 'Graine des Montagnes';
  img.className = 'print-logo';
};

// Fonction pour adapter la taille du texte
const adjustTextSize = () => {
  nextTick(() => {
    // Adapter le titre principal
    const titleElement = document.querySelector('.adaptive-title') as HTMLElement;
    if (titleElement) {
      adjustFontSize(titleElement, 74); // 74mm = largeur disponible
    }
    
    // Adapter le sous-titre
    const subtitleElement = document.querySelector('.adaptive-subtitle') as HTMLElement;
    if (subtitleElement) {
      adjustFontSize(subtitleElement, 74); // 74mm = largeur disponible
    }
  });
};

const adjustFontSize = (element: HTMLElement, maxWidth: number) => {
  const maxPixelWidth = maxWidth * 3.78; // Conversion mm vers pixels (approximative)
  let fontSize = 16; // Taille de départ en pt
  
  element.style.fontSize = fontSize + 'pt';
  
  // Réduire la taille jusqu'à ce que le texte tienne
  while (element.scrollWidth > maxPixelWidth && fontSize > 8) {
    fontSize -= 0.5;
    element.style.fontSize = fontSize + 'pt';
  }
};

// Surveiller les changements de props pour réajuster
watch(() => props.bag, adjustTextSize, { deep: true });

// Ajuster au montage
onMounted(() => {
  adjustTextSize();
});

// Exposer la référence pour le parent
defineExpose({
  printContent,
});

// Ajout de débogage
watch(
  () => props.bag,
  (newBag) => {
    if (newBag) {
      console.log('Bag data:', {
        id: newBag.selection_de_la_variete,
        name: props.getVarieteName(newBag.selection_de_la_variete?.toString()),
      });
    }
  },
  { immediate: true }
);
</script>

<style>
.print-template {
  width: 84mm;
  height: 145mm;
  background: white;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  margin: 0 auto;
}

.print-layout {
  width: 74mm;
  height: 135mm;
  padding: 3mm 5mm 5mm 5mm;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5mm;
  background: white;
  font-family: 'Times New Roman', serif;
}

.print-header {
  text-align: center;
  margin-top: -1mm;
}

.print-logo {
  max-width: 180px;
  height: auto;
  max-height: 100px;
  object-fit: contain;
  display: block;
  margin: 0 auto;
}

.print-title {
  font-size: 16pt;
  font-weight: bold;
  margin: 1mm 0;
  text-transform: uppercase;
  line-height: 1.1;
}

.adaptive-title {
  white-space: nowrap;
  width: 100%;
  text-align: center;
}

.print-subtitle-container {
  width: 100%;
  text-align: center;
  margin: 0.2mm 0 0 0;
}

.print-subtitle {
  font-size: 14pt;
  margin: 0;
}

.adaptive-subtitle {
  white-space: nowrap;
  width: 100%;
  display: inline-block;
  text-align: center;
}

.print-weight {
  font-size: 10pt;
  text-align: center;
  margin: 0 0 0.2mm 0;
}

.print-description {
  text-align: justify;
  margin: 1mm 0;
  font-size: 8pt;
  line-height: 1.2;
}

.print-semis {
  font-size: 10pt;
  text-align: justify;
  margin: 2mm 0;
}

.print-info {
  font-size: 8pt;
  margin: 1mm 0;
  text-align: center;
}

.print-footer {
  font-size: 8pt;
  margin-top: auto;
  text-align: center;
}

.print-website {
  text-align: center;
  margin: 1mm 0;
  font-size: 8pt;
}

.print-disclaimer {
  text-align: justify;
  margin: 1mm 0;
  font-size: 7pt;
  line-height: 1.2;
}

.print-network,
.print-usage {
  font-size: 7pt;
  text-align: center;
  font-style: italic;
  line-height: 1.1;
}

.print-bas-sachet {
  font-size: 7pt;
  text-align: center;
  line-height: 1.2;
  margin: 1mm 0;
}

.print-bas-sachet p {
  margin: 0.5mm 0;
  line-height: 1.2;
}

.print-bas-sachet strong {
  font-weight: bold;
}

.hidden {
  display: none;
}

.producer-logo {
  max-width: 100px;
  height: auto;
  max-height: 28mm;
  object-fit: contain;
  display: block;
  margin: 0 auto;
}

.footer-logo {
  height: 8mm;
  margin-top: 2mm;
  display: block;
  margin-left: auto;
  margin-right: auto;
}
</style>
