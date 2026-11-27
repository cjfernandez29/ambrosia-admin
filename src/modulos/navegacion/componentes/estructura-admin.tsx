"use client";

import Box from "@mui/material/Box";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { rutaInicialDe, useSesion } from "@/modulos/autenticacion";
import { ProveedorRanuraEncabezado } from "@/shared/componentes";
import { colores, consultaMenuLateralFijo, espacios } from "@/styles";
import { BarraSuperior } from "./barra-superior";
import { MenuDesplegable } from "./menu-desplegable";
import { MenuLateral } from "./menu-lateral";
import { MenuUsuario } from "./menu-usuario";
import { SaltarAlContenido } from "./saltar-al-contenido";
import { obtenerSeccionActiva } from "./seccion-activa";
import { seccionesDe } from "./secciones-navegacion";

const { margenPantalla } = espacios;

const soloConMenuLateral = { display: "none", [consultaMenuLateralFijo]: { display: "block" } };

export interface PropsEstructuraAdmin {
  children: ReactNode;
}

export function EstructuraAdmin({ children }: PropsEstructuraAdmin) {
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

  const secciones = seccionesDe(usuario.rol);
  const seccionActiva = obtenerSeccionActiva(ruta);
  const rutaInicial = rutaInicialDe(usuario.rol);
  const menuAbierto = menu.abierto && menu.ruta === ruta;
  const botonUsuario = (
    <Box data-testid="usuario-encabezado" sx={soloConMenuLateral}>
      <MenuUsuario usuario={usuario} />
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100dvh", backgroundColor: colores.fondoAdmin }}>
      <SaltarAlContenido />
      <BarraSuperior
        usuario={usuario}
        rutaInicial={rutaInicial}
        menuAbierto={menuAbierto}
        alAlternarMenu={() =>
          menuAbierto ? cerrarMenu({ devolverFoco: true }) : setMenu({ abierto: true, ruta })
        }
        refBotonMenu={botonMenu}
      />
      <MenuDesplegable
        abierto={menuAbierto}
        alCerrar={cerrarMenu}
        secciones={secciones}
        seccionActiva={seccionActiva}
      />
      <Box sx={{ display: "flex", minHeight: "100dvh" }}>
        <MenuLateral
          secciones={secciones}
          seccionActiva={seccionActiva}
          rutaInicial={rutaInicial}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {encabezados === 0 ? (
            <Box
              data-testid="usuario-sin-encabezado"
              sx={{
                ...soloConMenuLateral,
                [consultaMenuLateralFijo]: { display: "flex" },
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
              <MenuUsuario usuario={usuario} />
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
