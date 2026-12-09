/**
 * PU-05 y PU-06 · PlanesController.crear
 * Técnica: valores límite y partición de equivalencia sobre los campos del plan.
 */
jest.mock('../../src/models/planes.model', () => ({ crear: jest.fn() }));

const PlanModel = require('../../src/models/planes.model');
const { crear } = require('../../src/controllers/planes.controller');
const { crearRes } = require('../helpers/http');

const planValido = {
  nombre_plan: 'Fibra 100',
  tipo_plan: 'residencial',
  velocidad: '100 Mbps',
  precio: 79.9,
  descripcion: 'Plan de prueba',
  estado: 'activo',
};

describe('PlanesController.crear', () => {
  test('PU-05: rechaza con 400 un plan con precio 0 (valor límite) o sin campos obligatorios', async () => {
    for (const body of [{ ...planValido, precio: 0 }, { ...planValido, nombre_plan: '' }]) {
      const res = crearRes();
      await crear({ body }, res);
      expect(res.status).toHaveBeenCalledWith(400);
    }
    expect(PlanModel.crear).not.toHaveBeenCalled();
  });

  test('PU-06: crea el plan y responde 201 cuando todos los campos son válidos', async () => {
    PlanModel.crear.mockResolvedValue({ id: 10, ...planValido });
    const res = crearRes();

    await crear({ body: planValido }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: false }));
  });
});

describe('PlanesController.crear · asignación masiva (D17)', () => {
  test('PU-11: solo pasa al modelo los seis campos validados, aunque el body traiga otros', async () => {
    PlanModel.crear.mockResolvedValue({ id: 11, ...planValido });
    const res = crearRes();

    await crear({ body: { ...planValido, id: 999, usuario_id: 1, rol: 'admin' } }, res);

    expect(PlanModel.crear).toHaveBeenCalledWith(planValido);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('PU-12: si la BD falla responde 500 sin mostrar el error interno (D11)', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    PlanModel.crear.mockRejectedValue(new Error('duplicate key value violates unique constraint "planes_pkey"'));
    const res = crearRes();

    await crear({ body: planValido }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/constraint|planes_pkey/);
  });
});
