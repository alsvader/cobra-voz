/** Estado de los formularios de configuración del menú público. */
export type MenuSaveState = {
  /** Código del fallo del último envío; `null` si se guardó. */
  error: string | null;
  /** El último envío se guardó. Vive en memoria: recargar lo descarta. */
  saved: boolean;
  /** Sube en cada envío para que el aviso corresponda al último intento. */
  revision: number;
};

export const INITIAL_MENU_SAVE_STATE: MenuSaveState = {
  error: null,
  saved: false,
  revision: 0,
};
