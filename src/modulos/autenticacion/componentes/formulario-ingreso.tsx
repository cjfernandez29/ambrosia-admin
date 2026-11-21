"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { BotonPrincipal, CampoTexto, Icono } from "@/shared/componentes";
import { colores } from "@/styles";
import { textosAutenticacion } from "./autenticacion.textos";
import { AvisoRechazoIngreso } from "./aviso-rechazo-ingreso";
import {
  esquemaFormularioIngreso,
  type EntradaFormularioIngreso,
  type ValoresFormularioIngreso,
} from "./esquema-formulario-ingreso";
import { useIniciarSesion } from "./hooks/use-iniciar-sesion";

const textos = textosAutenticacion.formulario;

export function FormularioIngreso() {
  const { ingresar, ingresando, error, limpiarError } = useIniciarSesion();
  const [verContrasena, setVerContrasena] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<EntradaFormularioIngreso, unknown, ValoresFormularioIngreso>({
    resolver: zodResolver(esquemaFormularioIngreso),
    defaultValues: { correo: "", contrasena: "" },
  });

  const { ref: refCorreo, ...campoCorreo } = register("correo");
  const { ref: refContrasena, ...campoContrasena } = register("contrasena");

  const enviar = handleSubmit((valores) => {
    limpiarError();
    ingresar(valores, {
      onSettled: (_sesion, fallo) => {
        setValue("contrasena", "");
        if (fallo) setFocus("contrasena");
      },
    });
  });

  return (
    <Stack spacing={3} sx={{ width: "100%", maxWidth: 400 }}>
      <Stack spacing={1}>
        <Typography variant="h1" component="h1" sx={{ color: colores.verdeBosque }}>
          {textos.titulo}
        </Typography>
        <Typography variant="cuerpo" sx={{ color: colores.textoSuave }}>
          {textos.texto}
        </Typography>
      </Stack>

      <Box role="alert" aria-live="assertive">
        {error ? <AvisoRechazoIngreso error={error} /> : null}
      </Box>

      <Stack component="form" noValidate onSubmit={enviar} spacing={2.25}>
        <CampoTexto
          {...campoCorreo}
          inputRef={refCorreo}
          id="ingreso-correo"
          label={textos.correo}
          type="email"
          autoComplete="username"
          inputMode="email"
          fullWidth
          error={Boolean(errors.correo)}
          helperText={errors.correo?.message}
        />
        <CampoTexto
          {...campoContrasena}
          inputRef={refContrasena}
          id="ingreso-contrasena"
          label={textos.contrasena}
          type={verContrasena ? "text" : "password"}
          autoComplete="current-password"
          fullWidth
          error={Boolean(errors.contrasena)}
          helperText={errors.contrasena?.message}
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
        <Box sx={{ pt: 0.5 }}>
          <BotonPrincipal type="submit" icono={LogIn} cargando={ingresando} anchoCompleto>
            {textos.entrar}
          </BotonPrincipal>
        </Box>
      </Stack>
    </Stack>
  );
}
