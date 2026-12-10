import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { Button, Input, Modal } from "@/components/ui";
import { notify } from "@/shared/notify";
import { useCambiarContrasenaUsuarioMutation } from "../services/usuariosApi";

const MINIMO = 8;

/** Cuenta cuya contraseña se cambia. */
export interface CuentaContrasena {
  id: number;
  identificador: string;
  nombre?: string;
}

interface CambiarContrasenaModalProps {
  cuenta: CuentaContrasena | null;
  onClose: () => void;
}

/**
 * Cambia la contraseña de una cuenta de acceso (PUT /usuarios/{id}/password).
 * Montarlo con `key={cuenta?.id}` para que cada apertura empiece en blanco.
 */
export function CambiarContrasenaModal({ cuenta, onClose }: CambiarContrasenaModalProps) {
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cambiarContrasena, { isLoading }] = useCambiarContrasenaUsuarioMutation();

  const cerrar = () => {
    if (!isLoading) onClose();
  };

  const guardar = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!cuenta) return;
    if (password.length < MINIMO) {
      setError(`La contraseña debe tener al menos ${MINIMO} caracteres.`);
      return;
    }
    if (password !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setError(null);

    try {
      await cambiarContrasena({ id: cuenta.id, password }).unwrap();
      notify.success(`Contraseña actualizada para ${cuenta.nombre || cuenta.identificador}.`);
      onClose();
    } catch (err: unknown) {
      const data = (err as { data?: { message?: string; mensaje?: string; errors?: Record<string, string[]> } })
        ?.data;
      setError(
        data?.errors?.password?.[0] || data?.message || data?.mensaje || "No se pudo cambiar la contraseña.",
      );
    }
  };

  const ojo = (
    <button
      type="button"
      onClick={() => setMostrar((v) => !v)}
      className="hover:text-carbon cursor-pointer transition p-1 text-olivo/80 focus:outline-none"
      tabIndex={-1}
      aria-label={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"}
    >
      {mostrar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <Modal
      isOpen={Boolean(cuenta)}
      onClose={cerrar}
      title="Cambiar contraseña"
      description={
        cuenta
          ? `Cuenta de ${cuenta.nombre ? `${cuenta.nombre} · ` : ""}usuario ${cuenta.identificador}`
          : undefined
      }
      maxWidth="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={cerrar} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={() => guardar()}
            isLoading={isLoading}
            leftIcon={<KeyRound className="w-4 h-4" />}
          >
            Guardar contraseña
          </Button>
        </div>
      }
    >
      <form onSubmit={guardar} className="space-y-4">
        <Input
          label="Nueva contraseña"
          type={mostrar ? "text" : "password"}
          placeholder={`Mínimo ${MINIMO} caracteres`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          autoFocus
          rightIcon={ojo}
        />
        <Input
          label="Confirmar contraseña"
          type={mostrar ? "text" : "password"}
          placeholder="Repite la contraseña"
          value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value)}
          autoComplete="new-password"
          rightIcon={ojo}
        />
        <p className="text-xs text-olivo">
          Se cerrarán las sesiones abiertas de esta cuenta y deberá ingresar con la nueva contraseña. Su usuario, rol y estado no cambian.
        </p>
        {error && <p className="text-xs font-bold text-rose-700">{error}</p>}
        {/* Enviar con Enter */}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
