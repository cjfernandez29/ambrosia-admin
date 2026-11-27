import type { Components, Theme } from "@mui/material/styles";
import { acordeon, detalleAcordeon, resumenAcordeon } from "./accordion";
import { avatar } from "./avatar";
import { navegacionInferior, accionNavegacionInferior } from "./bottom-navigation";
import { boton } from "./button";
import { botonBase } from "./button-base";
import { tarjeta, papel } from "./card";
import { chip } from "./chip";
import { cssBase } from "./css-baseline";
import { ventana, capa } from "./dialog";
import { cajon } from "./drawer";
import { casilla } from "./checkbox";
import { radio } from "./radio";
import { aviso, contenidoAviso } from "./snackbar";
import { iconoPaso, etiquetaPaso, conectorPaso } from "./stepper";
import { campoTexto, campoContorno, etiquetaCampo } from "./text-field";
import { interruptor } from "./switch";
import { itemMenu, menu } from "./menu";
import { celdaTabla, filaTabla } from "./table";
import { pestana, pestanas } from "./tabs";
import { esqueleto } from "./skeleton";
import { pista } from "./tooltip";

export const componentesTema: Components<Theme> = {
  MuiCssBaseline: cssBase,
  MuiButtonBase: botonBase,
  MuiButton: boton,
  MuiAvatar: avatar,
  MuiAccordion: acordeon,
  MuiAccordionSummary: resumenAcordeon,
  MuiAccordionDetails: detalleAcordeon,
  MuiChip: chip,
  MuiTextField: campoTexto,
  MuiOutlinedInput: campoContorno,
  MuiInputLabel: etiquetaCampo,
  MuiCard: tarjeta,
  MuiPaper: papel,
  MuiDialog: ventana,
  MuiBackdrop: capa,
  MuiRadio: radio,
  MuiCheckbox: casilla,
  MuiSnackbar: aviso,
  MuiSnackbarContent: contenidoAviso,
  MuiStepIcon: iconoPaso,
  MuiStepLabel: etiquetaPaso,
  MuiStepConnector: conectorPaso,
  MuiDrawer: cajon,
  MuiBottomNavigation: navegacionInferior,
  MuiBottomNavigationAction: accionNavegacionInferior,
  MuiTableCell: celdaTabla,
  MuiTableRow: filaTabla,
  MuiSwitch: interruptor,
  MuiTooltip: pista,
  MuiMenu: menu,
  MuiMenuItem: itemMenu,
  MuiTabs: pestanas,
  MuiTab: pestana,
  MuiSkeleton: esqueleto,
};
