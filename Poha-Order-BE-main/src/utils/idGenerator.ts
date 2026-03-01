export const generateNewId = (lastId: string) => {
  const type = lastId.slice(0, 2);
  let newId: string = `${type}00001`;
  if (lastId) {
    const idNum = parseInt(lastId.slice(2), 10);
    newId = `${type}${(idNum + 1).toString().padStart(5, '0')}`;
  }
  return newId;
};
