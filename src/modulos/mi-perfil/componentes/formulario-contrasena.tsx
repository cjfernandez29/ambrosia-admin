"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { BloqueAviso, BotonPrincipal, CampoTexto, Icono, Tarjeta } from "@/shared/componentes";
import { camposDeError, mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import {
  VALORES_CONTRASENA_VACIOS,
  aCambioContrasena,
  esquemaFormularioContrasena,
  type ValoresFormularioContrasena,
} from "./esquema-formulario-contrasena";
import { useCambiarContrasena } from "./hooks/use-cambiar-contrasena";
import { textosMiPerfil } from "./mi-perfil.textos";

const textos = textosMiPerfil.contrasena;

function CampoContrasena(props: ComponentProps<typeof CampoTexto>) {
  const [visible, setVisible] = useState(false);

  return (
    <CampoTexto
      {...props}
      type={visible ? "text" : "password"}
      fullWidth
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                onClick={() => setVisible((actual) => !actual)}
                aria-label={visible ? textos.ocultar : textos.mostrar}
                aria-pressed={visible}
                edge="end"
                sx={{ width: 44, height: 44 }}
              >
                <Icono icono={visible ? EyeOff : Eye} />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export function FormularioContrasena() {
  const cambiar = useCambiarContrasena();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ValoresFormularioContrasena>({
    resolver: zodResolver(esquemaFormularioContrasena),
    defaultValues: VALORES_CONTRASENA_VACIOS,
  });
  const camposServidor = camposDeError(cambiar.error);
  const mensaje = mensajeDeError(cambiar.error, textos.error);

  const enviar = handleSubmit((valores) => {
    cambiar.mutate(aCambioContrasena(valores), {
      onSuccess: () => reset(VALORES_CONTRASENA_VACIOS),
    });
  });

  return (
    <Tarjeta component="section">
      <Typography variant="h2" component="h2" sx={{ mb: 2 }}>
        {textos.titulo}
      </Typography>
      <Box component="form" noValidate onSubmit={enviar} sx={{ display: "grid", gap: 2 }}>
        <CampoContrasena
          {...register("contrasenaActual")}
          label={textos.actual}
          autoComplete="current-password"
          error={Boolean(errors.contrasenaActual) || Boolean(camposServidor.contrasenaActual)}
          helperText={errors.contrasenaActual?.message ?? camposServidor.contrasenaActual}
        />
        <CampoContrasena
          {...register("contrasenaNueva")}
          label={textos.nueva}
          autoComplete="new-password"
          error={Boolean(errors.contrasenaNueva) || Boolean(camposServidor.contrasenaNueva)}
          helperText={
            errors.contrasenaNueva?.message ?? camposServidor.contrasenaNueva ?? textos.ayudaNueva
          }
        />
        <CampoContrasena
          {...register("repetirContrasena")}
          label={textos.repetir}
          autoComplete="new-password"
          error={Boolean(errors.repetirContrasena)}
          helperText={errors.repetirContrasena?.message}
        />
        {cambiar.error && !camposServidor.contrasenaActual ? (
          <Box role="alert">
            <BloqueAviso>{mensaje}</BloqueAviso>
          </Box>
        ) : null}
        <Box>
          <BotonPrincipal type="submit" cargando={cambiar.isPending}>
            {textos.guardar}
          </BotonPrincipal>
        </Box>
      </Box>
    </Tarjeta>
  );
}
