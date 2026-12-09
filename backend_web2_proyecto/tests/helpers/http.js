/**
 * Respuesta HTTP simulada para probar controladores y middlewares
 * sin levantar el servidor (pruebas unitarias).
 */
const crearRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

module.exports = { crearRes };
