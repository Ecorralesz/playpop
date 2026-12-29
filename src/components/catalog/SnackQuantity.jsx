import { useId } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { snackSubtotal } from '../../config/contact';
import { formatColones, pricing } from '../../data/pricing';

export default function SnackQuantity({ value, onChange }) {
  const id = useId();
  const subtotal = snackSubtotal(value);
  const valid = subtotal !== null;
  const min = pricing.snacks.minimumQuantity;
  return (
    <Form.Group controlId={id} className="mb-4">
      <Form.Label className="fw-bold">Cantidad de unidades</Form.Label>
      <InputGroup>
        <Button
          type="button"
          aria-label="Restar una unidad"
          disabled={!valid || Number(value) <= min}
          onClick={() => onChange(String(Number(value) - 1))}
        >
          −
        </Button>
        <Form.Control
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!valid}
          aria-describedby={id + '-hint'}
        />
        <Button
          type="button"
          aria-label="Sumar una unidad"
          disabled={!valid || snackSubtotal(Number(value) + 1) === null}
          onClick={() => onChange(String(Number(value) + 1))}
        >
          +
        </Button>
      </InputGroup>
      <p id={id + '-hint'} className="mt-2">
        Cantidad mínima: {min} unidades. Usa solo números enteros.
      </p>
      <div role="status" aria-atomic="true" className="fw-bold text-break">
        {valid
          ? 'Subtotal: ' + formatColones(subtotal)
          : 'Revisa la cantidad para calcular el subtotal.'}
      </div>
    </Form.Group>
  );
}
