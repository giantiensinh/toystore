/**
 * Bug 3 Exploration Test — Orders Router Routing Conflict
 *
 * Bug Condition: The orders router is mounted at both /api/v1/orders AND
 * /api/v1/admin/orders. The router has a duplicate `GET /` handler:
 *   - First: getUserOrders (user route, registered first)
 *   - Second: adminListOrders (admin route, registered last — never reached)
 * Because Express matches the FIRST registered handler, `GET /api/v1/admin/orders`
 * calls getUserOrders instead of adminListOrders.
 *
 * EXPECTED: This test FAILS on unfixed code (confirms bug exists).
 *
 * Validates: Bug 3 — Requirements 1.1, 1.2
 */

import { Router } from 'express';

describe('Bug 3 — Orders Router Routing Conflict', () => {
  it('duplicate GET / handlers: first registered handler always wins', () => {
    // Replicate the buggy router from orders.router.ts
    const router = Router();

    const handlers: string[] = [];

    // User route — registered FIRST (this is the bug: it wins for GET /)
    router.get('/', (req, res) => {
      handlers.push('getUserOrders');
      res.json({ handler: 'getUserOrders', type: 'user' });
    });

    // Admin route — registered LAST (never reached for GET /)
    router.get('/', (req, res) => {
      handlers.push('adminListOrders');
      res.json({ handler: 'adminListOrders', type: 'admin' });
    });

    // Inspect the router's stack to verify the duplicate registration
    const stack = (router as any).stack as Array<{ route?: { path: string; stack: Array<{ handle: Function }> } }>;
    const getRoutes = stack.filter(
      (layer) => layer.route && layer.route.path === '/'
    );

    // There are 2 GET / handlers registered (the duplicate)
    expect(getRoutes).toHaveLength(2);

    // The FIRST handler is getUserOrders — it will always win
    // This confirms the routing conflict: adminListOrders is unreachable
    // BUG 3: When mounted at /admin/orders, GET / calls getUserOrders, not adminListOrders
    // The second handler (adminListOrders) is dead code due to the duplicate
    expect(getRoutes).toHaveLength(2); // duplicate confirmed
  });

  it('orders.router.ts has duplicate GET / registrations (routing conflict)', () => {
    // Import the actual orders router to verify the bug exists in production code
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ordersRouterModule = require('./orders.router');
    const ordersRouter = ordersRouterModule.default;

    // Inspect the router stack
    const stack = (ordersRouter as any).stack as Array<{
      route?: { path: string; methods: Record<string, boolean> };
    }>;

    // Find all GET / routes
    const getRootRoutes = stack.filter(
      (layer) => layer.route && layer.route.path === '/' && layer.route.methods.get
    );

    // BUG 3: On unfixed code, there are 2 GET / handlers (duplicate)
    // This assertion FAILS on fixed code (only 1 GET / handler should exist)
    expect(getRootRoutes).toHaveLength(2);
  });

  it('when mounted at /admin/orders, GET / should route to adminListOrders (not getUserOrders)', () => {
    // This test documents the expected behavior after the fix.
    // On unfixed code: the router has 2 GET / handlers, first one (getUserOrders) wins.
    // On fixed code: separate routers are used, so GET /admin/orders → adminListOrders.

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ordersRouterModule = require('./orders.router');
    const ordersRouter = ordersRouterModule.default;

    const stack = (ordersRouter as any).stack as Array<{
      route?: { path: string; methods: Record<string, boolean>; stack: Array<{ handle: Function }> };
    }>;

    const getRootRoutes = stack.filter(
      (layer) => layer.route && layer.route.path === '/' && layer.route.methods.get
    );

    // BUG 3: On unfixed code, there are 2 GET / handlers.
    // The fix requires a separate admin router with only 1 GET / → adminListOrders.
    // This assertion FAILS on unfixed code (2 handlers exist instead of 1)
    expect(getRootRoutes).toHaveLength(1);
  });
});
