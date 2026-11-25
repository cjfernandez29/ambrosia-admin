"use client";

import Box from "@mui/material/Box";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { rutaInicialDe, useSesion } from "@/modulos/autenticacion";
import { ProveedorRanuraEncabezado } from "@/shared/componentes";
import { useDispositivo } from "@/shared/hooks";
import { colores, espacios } from "@/styles";
import { BarraSuperior } from "./barra-superior";
import { MenuDesplegable } from "./menu-desplegable";
import { useMenuLateralFijo } from "./hooks/use-menu-lateral-fijo";
import { MenuLateral } from "./menu-lateral";
import { MenuUsuario } from "./menu-usuario";
import { SaltarAlContenido } from "./saltar-al-contenido";
import { obtenerSeccionActiva } from "./seccion-activa";
import { seccionesDe, type ContadoresMenu } from "./secciones-navegacion";

const { margenPantalla } = espacios;

export interface PropsEstructuraAdmin {
  contadores: ContadoresMenu | null;
  children: ReactNode;
}

export function EstructuraAdmin({ contadores, children }: PropsEstructuraAdmin) {
  const dispositivo = useDispositivo();
  const menuLateralFijo = useMenuLateralFijo();
  const ruta = usePathname();
  const { usuario } = useSesion();
  const [menu, setMenu] = useState({ abierto: false, ruta });
  const botonMenu = useRef<HTMLButtonElement>(null);
  const [encabezados, setEncabezados] = useState(0);

  const registrarEncabezado = useCallback(() => {
    setEncabezados((cantidad) => cantidad + 1);
    return () => setEncabezados((cantidad) => cantidad - 1);
  }, []);

  const cerrarMenu = useCallback(
    (opciones?: { devolverFoco?: boolean }) => {
      setMenu({ abierto: false, ruta });
      if (opciones?.devolverFoco) botonMenu.current?.focus();
    },
    [ruta],
  );

  if (!usuario) return null;

  const datos = {
    usuario,
    secciones: seccionesDe(usuario.rol),
    seccionActiva: obtenerSeccionActiva(ruta),
    contadores,
    rutaInicial: rutaInicialDe(usuario.rol),
  };
  const contenido = <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>;

  if (menuLateralFijo) {
    const botonUsuario = <MenuUsuario usuario={usuario} />;
    return (
      <Box sx={{ minHeight: "100dvh", backgroundColor: colores.fondoAdmin }}>
        <SaltarAlContenido />
        <Box sx={{ display: "flex", minHeight: "100dvh" }}>
          <MenuLateral {...datos} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {encabezados === 0 ? (
              <Box
                data-testid="usuario-sin-encabezado"
                sx={{
                  display: "flex",
                  justifyContent: "flex-end",
                  px: {
                    escritorio: `${margenPantalla.escritorio.horizontal}px`,
                    escritorioAmplio: `${margenPantalla.escritorioAmplio.horizontal}px`,
                  },
                  pt: {
                    escritorio: `${margenPantalla.escritorio.vertical}px`,
                    escritorioAmplio: `${margenPantalla.escritorioAmplio.vertical}px`,
                  },
                }}
              >
                {botonUsuario}
              </Box>
            ) : null}
            <ProveedorRanuraEncabezado contenido={botonUsuario} registrar={registrarEncabezado}>
              {children}
            </ProveedorRanuraEncabezado>
          </Box>
        </Box>
      </Box>
    );
  }

  const menuAbierto = menu.abierto && menu.ruta === ruta;

  return (
    <Box sx={{ minHeight: "100dvh", backgroundColor: colores.fondoAdmin }}>
      <SaltarAlContenido />
      <BarraSuperior
        usuario={usuario}
        usuarioCompacto={dispositivo === "movil"}
        rutaInicial={datos.rutaInicial}
        menuAbierto={menuAbierto}
        alAlternarMenu={() =>
          menuAbierto ? cerrarMenu({ devolverFoco: true }) : setMenu({ abierto: true, ruta })
        }
        refBotonMenu={botonMenu}
      />
      <MenuDesplegable abierto={menuAbierto} alCerrar={cerrarMenu} {...datos} />
      {contenido}
    </Box>
  );
}
