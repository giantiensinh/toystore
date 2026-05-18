import { reportsService } from './reports.service';
import { prisma as db } from '../../config/database';

/**
 * Manual test file for Reports Module
 * Run with: npx ts-node src/modules/reports/reports.test.ts
 */

async function testReportsModule() {
  console.log('Starting Reports Module Tests...\n');

  try {
    // Test 1: Get Revenue
    console.log('Test 1: getRevenue()');
    const startDate = new Date('2026-01-01');
    const endDate = new Date('2026-04-15');
    const revenue = await reportsService.getRevenue(startDate, endDate);
    console.log('✓ Revenue data retrieved:', revenue.length, 'days');
    console.log('  Sample:', revenue.slice(0, 2));

    // Test 2: Get Top Products
    console.log('\nTest 2: getTopProducts()');
    const topProducts = await reportsService.getTopProducts(startDate, endDate);
    console.log('✓ Top products retrieved:', topProducts.length, 'products');
    console.log('  Sample:', topProducts.slice(0, 2));

    // Test 3: Get Summary
    console.log('\nTest 3: getSummary()');
    const summary = await reportsService.getSummary(startDate, endDate);
    console.log('✓ Summary retrieved:');
    console.log('  Total Orders:', summary.totalOrders);
    console.log('  Total Revenue:', summary.totalRevenue);
    console.log('  New Users:', summary.newUsersCount);

    console.log('\n✓ All tests passed!');
  } catch (error) {
    console.error('✗ Test failed:', error);
  } finally {
    await db.$disconnect();
  }
}

testReportsModule();
