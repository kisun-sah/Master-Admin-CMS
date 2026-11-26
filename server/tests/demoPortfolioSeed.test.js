import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { seedDemoPortfolio, DEMO_PROJECTS, DEMO_PRODUCTS } from '../src/utils/seedDemoPortfolio.js';
import { PortfolioItem } from '../src/models/PortfolioItem.js';

test('Phase 6 Demo Projects & Products Seeder (Isolated DB & Idempotency)', async (t) => {
  const devUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/master_admin_cms_dev';

  t.after(async () => {
    await mongoose.connection.close();
    setTimeout(() => process.exit(0), 50);
  });

  await t.test('Seeds exactly 5 demo projects and 5 demo products idempotently on isolated DB', async () => {
    const first = await seedDemoPortfolio({ mongoUri: devUri });
    assert.ok(first.database.includes('master_admin_cms_dev'));

    const projectSlugs = DEMO_PROJECTS.map((p) => p.slug);
    const productSlugs = DEMO_PRODUCTS.map((p) => p.slug);

    const projectsCount = await PortfolioItem.countDocuments({ itemType: 'project', slug: { $in: projectSlugs } });
    const productsCount = await PortfolioItem.countDocuments({ itemType: 'product', slug: { $in: productSlugs } });
    assert.equal(projectsCount, 5);
    assert.equal(productsCount, 5);

    // Re-run must skip all 5+5 without creating duplicates or overwriting
    const second = await seedDemoPortfolio({ mongoUri: devUri });
    assert.equal(second.createdProjects, 0);
    assert.equal(second.skippedProjects, 5);
    assert.equal(second.createdProducts, 0);
    assert.equal(second.skippedProducts, 5);
  });
});
