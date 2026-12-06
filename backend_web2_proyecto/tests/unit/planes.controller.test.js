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
