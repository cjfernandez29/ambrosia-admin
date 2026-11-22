"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import { Controller, useForm } from "react-hook-form";
import { BotonSecundario, CampoTexto } from "@/shared/componentes";
import {
  ENTREGAS_INMEDIATAS,
  esquemaHorarioPedidos,
  type HorarioPedidos,
} from "../dominio/configuracion";
import { textosConfiguracion } from "./configuracion.textos";
import { useGuardarPedidos } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.pedidos;

export function BloquePedidos({ inicial }: { inicial: HorarioPedidos }) {
  const guardar = useGuardarPedidos();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<HorarioPedidos>({
    resolver: zodResolver(esquemaHorarioPedidos),
    defaultValues: inicial,
  });

  const enviar = handleSubmit((valores) => guardar.mutate(valores));

  return (
    <Box component="form" noValidate onSubmit={enviar}>
      <TarjetaBloque
        titulo={textos.titulo}
        texto={textos.texto}
        error={guardar.error}
        accion={
          <BotonSecundario type="submit" cargando={guardar.isPending}>
            {textosConfiguracion.guardar}
          </BotonSecundario>
        }
      >
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { movil: "1fr", tablet: "repeat(2, minmax(0, 1fr))" },
          }}
        >
          <CampoTexto
            {...register("horaInicio")}
            label={textos.horaInicio}
            type="time"
            fullWidth
            error={Boolean(errors.horaInicio)}
            helperText={errors.horaInicio?.message}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <CampoTexto
            {...register("horaFin")}
            label={textos.horaFin}
            type="time"
            fullWidth
            error={Boolean(errors.horaFin)}
            helperText={errors.horaFin?.message}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Box>
        <Controller
          control={control}
          name="entregaInmediataMin"
          render={({ field }) => (
            <CampoTexto
              select
              label={textos.entregaInmediata}
              fullWidth
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              error={Boolean(errors.entregaInmediataMin)}
              helperText={errors.entregaInmediataMin?.message}
            >
              {ENTREGAS_INMEDIATAS.map((opcion) => (
                <MenuItem key={opcion} value={opcion}>
                  {textos.opciones[opcion]}
                </MenuItem>
              ))}
            </CampoTexto>
          )}
        />
      </TarjetaBloque>
    </Box>
  );
}
