import heroSedanImg from '../../assets/landing/hero-sedan.jpg';
import driverCockpitImg from '../../assets/landing/driver-cockpit.jpg';
import corporateBackseatImg from '../../assets/landing/corporate-backseat.jpg';
import safetyChauffeurImg from '../../assets/landing/safety-chauffeur.jpg';

export type WorkspaceBackgroundPresetId =
  | 'aurora'
  | 'grid'
  | 'sedan'
  | 'cockpit'
  | 'corporate'
  | 'chauffeur'
  | 'none'
  | 'custom';

export type WorkspaceBackgroundIntensity = 'subtle' | 'balanced' | 'vivid';

export interface WorkspaceBackgroundPreset {
  id: Exclude<WorkspaceBackgroundPresetId, 'custom'>;
  label: string;
  description: string;
  kind: 'css' | 'image';
  imageUrl?: string;
}

export const WORKSPACE_BACKGROUND_PRESETS: WorkspaceBackgroundPreset[] = [
  {
    id: 'aurora',
    label: 'Aurora dorada',
    description: 'Brillo ambiental sutil dorado y mineral',
    kind: 'css',
  },
  {
    id: 'grid',
    label: 'Grilla ejecutiva',
    description: 'Patrón arquitectónico con halo superior',
    kind: 'css',
  },
  {
    id: 'sedan',
    label: 'Sedán nocturno',
    description: 'Fotografía ejecutiva en ciudad',
    kind: 'image',
    imageUrl: heroSedanImg,
  },
  {
    id: 'cockpit',
    label: 'Cabina de conducción',
    description: 'Interior nocturno de vehículo',
    kind: 'image',
    imageUrl: driverCockpitImg,
  },
  {
    id: 'corporate',
    label: 'Traslado corporativo',
    description: 'Asiento ejecutivo en horario nocturno',
    kind: 'image',
    imageUrl: corporateBackseatImg,
  },
  {
    id: 'chauffeur',
    label: 'Servicio premium',
    description: 'Chofer ejecutivo al atardecer',
    kind: 'image',
    imageUrl: safetyChauffeurImg,
  },
  {
    id: 'none',
    label: 'Liso clásico',
    description: 'Fondo sólido sin textura ni imagen',
    kind: 'css',
  },
];

export const BACKGROUND_INTENSITY_OPTIONS: Array<{
  value: WorkspaceBackgroundIntensity;
  label: string;
}> = [
  { value: 'subtle', label: 'Sutil' },
  { value: 'balanced', label: 'Equilibrado' },
  { value: 'vivid', label: 'Intenso' },
];

export function getPresetImageUrl(
  preset: WorkspaceBackgroundPresetId,
  customDataUrl: string | null,
): string | null {
  if (preset === 'custom') return customDataUrl;
  const found = WORKSPACE_BACKGROUND_PRESETS.find((item) => item.id === preset);
  return found?.imageUrl ?? null;
}

/**
 * Compresses an uploaded image file into a lightweight JPEG data URL (max 1600px)
 * so it persists reliably in localStorage without exceeding browser quota.
 */
export function compressBackgroundImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No pudimos leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
      img.onload = () => {
        const maxWidth = 1600;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Tu navegador no soporta procesamiento de imágenes.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          resolve(dataUrl);
        } catch {
          reject(new Error('No pudimos procesar la imagen seleccionada.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
