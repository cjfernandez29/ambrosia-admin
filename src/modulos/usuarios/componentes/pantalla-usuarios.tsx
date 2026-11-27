"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { Pencil, Plus, Power, PowerOff } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useSesion } from "@/modulos/autenticacion";
import {
  BotonPrincipal,
  Buscador,
  Confirmacion,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  Icono,
  Pastilla,
  Tarjeta,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { useValorDiferido } from "@/shared/hooks";
import { ROLES, TAMANO_PAGINA_USUARIOS, type UsuarioEquipo } from "../dominio/usuario-equipo";
import { useCambiarEstadoUsuario, useUsuarios } from "./hooks/use-usuarios";
import { textosUsuarios } from "./usuarios.textos";
import { EsqueletoUsuarios } from "./esqueleto-usuarios";

const FormularioUsuario = dynamic(() =>
  import("./formulario-usuario").then((modulo) => modulo.FormularioUsuario),
);

const textos = textosUsuarios;

type Ventana = { tipo: "crear" } | { tipo: "editar"; usuario: UsuarioEquipo } | null;

export function PantallaUsuarios() {
  const { usuario: actual } = useSesion();
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [ventana, setVentana] = useState<Ventana>(null);
  const [porDesactivar, setPorDesactivar] = useState<UsuarioEquipo | null>(null);
  const q = useValorDiferido(busqueda.trim(), 250);
  const consulta = useUsuarios({ q: q || undefined, pagina });
  const cambiar = useCambiarEstadoUsuario();

  const columnas: ColumnaTabla<UsuarioEquipo>[] = [
    {
      id: "nombre",
      encabezado: textos.tabla.columnas.nombre,
      esencial: true,
      celda: (fila) => (fila.id === actual?.id ? `${fila.nombre} ${textos.tabla.tu}` : fila.nombre),
    },
    { id: "correo", encabezado: textos.tabla.columnas.correo, celda: (fila) => fila.correo },
    {
      id: "rol",
      encabezado: textos.tabla.columnas.rol,
      celda: (fila) => textos.roles[fila.rol].nombre,
    },
    {
      id: "estado",
      encabezado: textos.tabla.columnas.estado,
      celda: (fila) => (
        <Pastilla variante={fila.activo ? "info" : "alergia"}>
          {fila.activo ? textos.tabla.activo : textos.tabla.inactivo}
        </Pastilla>
      ),
    },
    {
      id: "acciones",
      encabezado: textos.tabla.columnas.acciones,
      esencial: true,
      alinear: "center",
      celda: (fila) => (
        <Box sx={{ display: "inline-flex", gap: 0.5 }}>
          <IconButton
            aria-label={textos.tabla.editar(fila.nombre)}
            onClick={() => setVentana({ tipo: "editar", usuario: fila })}
            sx={{ width: 44, height: 44 }}
          >
            <Icono icono={Pencil} />
          </IconButton>
          {fila.activo ? (
            <IconButton
              aria-label={textos.tabla.desactivar(fila.nombre)}
              disabled={fila.id === actual?.id || cambiar.isPending}
              onClick={() => setPorDesactivar(fila)}
              sx={{ width: 44, height: 44 }}
            >
              <Icono icono={PowerOff} />
            </IconButton>
          ) : (
            <IconButton
              aria-label={textos.tabla.activar(fila.nombre)}
              disabled={cambiar.isPending}
              onClick={() => cambiar.mutate({ id: fila.id, activo: true })}
              sx={{ width: 44, height: 44 }}
            >
              <Icono icono={Power} />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];

  const datos = consulta.data;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha
        titulo={textos.titulo}
        descripcion={textos.descripcion}
        accion={
          <BotonPrincipal icono={Plus} onClick={() => setVentana({ tipo: "crear" })}>
            {textos.agregar}
          </BotonPrincipal>
        }
      />
      <Box sx={{ display: "grid", gap: 2.5 }}>
        <Box sx={{ display: "flex", justifyContent: { escritorio: "flex-end" } }}>
          <Buscador
            etiqueta={textos.buscador.etiqueta}
            marcador={textos.buscador.marcador}
            valor={busqueda}
            onCambiar={(valor) => {
              setBusqueda(valor);
              setPagina(1);
            }}
          />
        </Box>
        {consulta.isPending ? (
          <EsqueletoUsuarios etiqueta={textos.cargando} />
        ) : null}
        {consulta.isError ? (
          <EstadoError
            titulo={textos.errorCarga.titulo}
            texto={textos.errorCarga.texto}
            alReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {datos ? (
          <TablaPaginada
            titulo={textos.tabla.titulo}
            columnas={columnas}
            filas={datos.items}
            claveFila={(fila) => fila.id}
            textoVacio={textos.tabla.vacio}
            paginacion={{
              total: datos.total,
              porPagina: TAMANO_PAGINA_USUARIOS,
              pagina: datos.pagina,
              unidad: textos.tabla.unidad,
              onCambiar: setPagina,
            }}
          />
        ) : null}
        <Box
          component="section"
          aria-label={textos.tarjetasRoles}
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { movil: "1fr", escritorio: "repeat(3, minmax(0, 1fr))" },
          }}
        >
          {ROLES.map((rol) => (
            <Tarjeta key={rol} component="article">
              <Typography variant="h3" component="h2" sx={{ mb: 0.5 }}>
                {textos.roles[rol].nombre}
              </Typography>
              <Typography variant="cuerpo" component="p">
                {textos.roles[rol].descripcion}
              </Typography>
            </Tarjeta>
          ))}
        </Box>
      </Box>
      {ventana ? (
        <FormularioUsuario
          key={ventana.tipo === "editar" ? ventana.usuario.id : "nuevo"}
          usuario={ventana.tipo === "editar" ? ventana.usuario : null}
          alCerrar={() => setVentana(null)}
        />
      ) : null}
      <Confirmacion
        abierta={porDesactivar !== null}
        titulo={textos.confirmacion.titulo}
        texto={textos.confirmacion.texto(porDesactivar?.nombre ?? "")}
        confirmar={textos.confirmacion.confirmar}
        cancelar={textos.confirmacion.cancelar}
        confirmando={cambiar.isPending}
        alCancelar={() => setPorDesactivar(null)}
        alConfirmar={() => {
          if (!porDesactivar) return;
          cambiar.mutate(
            { id: porDesactivar.id, activo: false },
            { onSettled: () => setPorDesactivar(null) },
          );
        }}
      />
    </ContenedorPantalla>
  );
}
