import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { getDB, initialData, saveDB } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/auth.js';

try {
  const existing = await getDB();
  if (existing.products.length || existing.rawMaterials.length || existing.users.length) {
    console.log('La base ya contiene datos; no se modificó la información existente.');
  } else {
    const seed = structuredClone(initialData);
    seed.users = await Promise.all(seed.users.map(async user => {
      const { password, ...safeUser } = user;
      return { ...safeUser, passwordHash: await hashPassword(password), isActive: true };
    }));
    await saveDB(seed);
    console.log(`Datos iniciales cargados: ${seed.products.length} dulces/bandejas, ${seed.rawMaterials.length} materiales, ${seed.recipes.length} recetas y ${seed.users.length} usuarios.`);
  }
} catch (error) {
  console.error('No se pudo preparar la base de datos:', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
