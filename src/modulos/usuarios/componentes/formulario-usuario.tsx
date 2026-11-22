"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import { Eye, EyeOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  BloqueAviso,
  BotonPrincipal,
  BotonSecundario,
  CampoTexto,
  GrupoChips,
  Icono,
  Ventana,
} from "@/shared/componentes";
import { camposDeError, mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import { ROLES, type UsuarioEquipo } from "../dominio/usuario-equipo";
import {
  VALORES_USUARIO_NUEVO,
  aCambiosUsuario,
  aNuevoUsuario,
  aValoresFormulario,
  crearEsquemaFormularioUsuario,
  type ValoresFormularioUsuario,
} from "./esquema-formulario-usuario";
import { useGuardarUsuario } from "./hooks/use-usuarios";
import { textosUsuarios } from "./usuarios.textos";

const textos = textosUsuarios.formulario;

export interface PropsFormularioUsuario {
  usuario: UsuarioEquipo | null;
  alCerrar: () => void;
}

export function FormularioUsuario({ usuario, alCerrar }: PropsFormularioUsuario) {
  const guardar = useGuardarUsuario(usuario?.id ?? null);
  const [verContrasena, setVerContrasena] = useState(false);
  const esquema = useMemo(
    () => crearEsquemaFormularioUsuario(usuario ? "editar" : "crear"),
    [usuario],
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresFormularioUsuario>({
    resolver: zodResolver(esquema),
    defaultValues: usuario ? aValoresFormulario(usuario) : VALORES_USUARIO_NUEVO,
  });
  const camposServidor = camposDeError(guardar.error);
  const mensaje = mensajeDeError(guardar.error, textos.errorGuardar);

  const enviar = handleSubmit((valores) => {
    guardar.mutate(usuario ? aCambiosUsuario(valores, usuario) : aNuevoUsuario(valores), {
      onSuccess: alCerrar,
    });
  });

  return (
    <Ventana
      abierta
      alCerrar={alCerrar}
      titulo={usuario ? textos.tituloEditar : textos.tituloCrear}
      forma="completa-en-movil"
      ancho={520}
      acciones={
        <>
          <BotonSecundario onClick={alCerrar}>{textos.cancelar}</BotonSecundario>
          <BotonPrincipal cargando={guardar.isPending} onClick={enviar}>
            {textos.guardar}
          </BotonPrincipal>
        </>
      }
    >
      <Box component="form" noValidate onSubmit={enviar} sx={{ display: "grid", gap: 2 }}>
        <CampoTexto
          {...register("nombre")}
          label={textos.nombre}
          autoComplete="off"
          fullWidth
          error={Boolean(errors.nombre) || Boolean(camposServidor.nombre)}
          helperText={errors.nombre?.message ?? camposServidor.nombre}
        />
        <CampoTexto
          {...register("correo")}
          label={textos.correo}
          type="email"
          autoComplete="off"
          fullWidth
          error={Boolean(errors.correo) || Boolean(camposServidor.correo)}
          helperText={errors.correo?.message ?? camposServidor.correo}
        />
        <CampoTexto
          {...register("contrasena")}
          label={textos.contrasena}
          type={verContrasena ? "text" : "password"}
          autoComplete="new-password"
          fullWidth
          error={Boolean(errors.contrasena) || Boolean(camposServidor.contrasena)}
          helperText={
            errors.contrasena?.message ??
            camposServidor.contrasena ??
            (usuario ? textos.contrasenaAyudaEditar : textos.contrasenaAyudaCrear)
          }
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setVerContrasena((actual) => !actual)}
                    aria-label={verContrasena ? textos.ocultarContrasena : textos.mostrarContrasena}
                    aria-pressed={verContrasena}
                    edge="end"
                    sx={{ width: 44, height: 44 }}
                  >
                    <Icono icono={verContrasena ? EyeOff : Eye} />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        <Controller
          control={control}
          name="rol"
          render={({ field }) => (
            <Box>
              <Typography variant="h3" component="p" sx={{ mb: 1 }}>
                {textos.rol}
              </Typography>
              <GrupoChips
                etiqueta={textos.rol}
                opciones={ROLES.map((rol) => ({
                  valor: rol,
                  etiqueta: textosUsuarios.roles[rol].nombre,
                }))}
                valor={field.value}
                onCambiar={field.onChange}
              />
            </Box>
          )}
        />
        {guardar.error ? (
          <Box role="alert">
            <BloqueAviso>{mensaje}</BloqueAviso>
          </Box>
        ) : null}
      </Box>
    </Ventana>
  );
}
