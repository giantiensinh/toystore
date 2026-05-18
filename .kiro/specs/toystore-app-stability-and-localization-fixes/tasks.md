# Implementation Plan

## Phase 1: Bug Condition Exploration (Before Fix)

- [x] 1. Write network connection bug condition exploration test
  - **Property 1: Bug Condition** - Hardcoded IP Network Failure
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - Test that mobile app API client uses hardcoded IP that fails on different networks
  - Verify error messages are not in Vietnamese or not actionable
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found (e.g., "API client uses 10.0.49.66 which fails on 192.168.2.x network")
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Write backend complexity bug condition exploration test
  - **Property 1: Bug Condition** - Backend Setup Complexity
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - Test that backend requires Docker, PostgreSQL, Prisma, migrations to start
  - Verify there's no mock mode available for quick development
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found (e.g., "Backend requires PostgreSQL connection, cannot start without database")
  - _Requirements: 1.5, 1.6, 1.7, 1.8_

## Phase 2: Preservation Tests (Before Fix)

- [x] 3. Write preservation property tests for authentication flow
  - **Property 2: Preservation** - Authentication Flow Preservation
  - **IMPORTANT**: Follow observation-first methodology
  - Observe: Login with valid credentials returns JWT token on unfixed code
  - Observe: Authenticated requests include JWT in Authorization header
  - Write property-based test: for all valid login credentials, system authenticates and returns JWT token
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2_

- [x] 4. Write preservation property tests for API functionality
  - **Property 2: Preservation** - API Functionality Preservation
  - **IMPORTANT**: Follow observation-first methodology
  - Observe: Products, cart, orders, categories endpoints return correct response format
  - Write property-based test: for all API requests, response format remains consistent
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.3, 3.4_

## Phase 3: Implementation

- [ ] 5. Fix network connectivity issues

  - [x] 5.1 Implement dynamic IP detection and configuration
    - Add environment-based configuration in `toystore-mobile/src/api/client.ts`
    - Support EXPO_PUBLIC_BACKEND_IP and EXPO_PUBLIC_BACKEND_PORT environment variables
    - Add fallback to common local network patterns
    - _Bug_Condition: isNetworkBugCondition(request) - hardcoded IP fails on different networks_
    - _Expected_Behavior: Dynamic IP detection with environment variable support_
    - _Preservation: All existing API endpoints continue to work with same response format_
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 5.2 Implement Vietnamese error messages
    - Add getVietnameseErrorMessage function in API client
    - Handle ECONNREFUSED, ECONNABORTED, ENOTFOUND, network offline cases
    - Provide actionable troubleshooting steps in Vietnamese
    - _Bug_Condition: Generic error messages without Vietnamese guidance_
    - _Expected_Behavior: Clear Vietnamese error messages with troubleshooting steps_
    - _Preservation: Error handling does not break existing flow_
    - _Requirements: 2.1, 2.2_

  - [x] 5.3 Add connection status check and settings screen
    - Add checkBackendConnection function for health checks
    - Create settings screen or modal for backend IP configuration
    - Store IP in AsyncStorage for persistence
    - Add "Test Connection" button
    - _Bug_Condition: No way to configure or test backend connection_
    - _Expected_Behavior: User can configure IP and test connection_
    - _Preservation: Existing UI components remain unchanged_
    - _Requirements: 2.3, 2.4_

  - [ ] 5.4 Verify network bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Network Connection Success
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: Expected Behavior Properties from design_

  - [ ] 5.5 Verify network preservation tests still pass
    - **Property 2: Preservation** - Authentication and API Functionality
    - **IMPORTANT**: Re-run the SAME tests from tasks 3 and 4 - do NOT write new tests
    - Run preservation property tests from steps 3 and 4
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all tests still pass after fix (no regressions)

- [ ] 6. Fix backend complexity issues

  - [x] 6.1 Create mock data store
    - Create `toystore-backend/src/mock-data.ts`
    - Define MockUser, MockProduct, MockCategory, MockCart, MockOrder interfaces
    - Implement in-memory data stores
    - Add initializeMockData function with seed data
    - _Bug_Condition: isBackendComplexityBugCondition(setup) - requires Docker/PostgreSQL/Prisma_
    - _Expected_Behavior: In-memory data storage without external dependencies_
    - _Preservation: Same API response format as real backend_
    - _Requirements: 2.5, 2.6_

  - [x] 6.2 Create mock mode router
    - Create `toystore-backend/src/modes/mock-mode.ts`
    - Implement auth endpoints (register, login)
    - Implement products, categories, cart, orders endpoints
    - Use bcrypt for password hashing, jwt for tokens
    - _Bug_Condition: No alternative mode without database_
    - _Expected_Behavior: Full API functionality with in-memory storage_
    - _Preservation: Same response format as real database mode_
    - _Requirements: 2.5, 2.6_

  - [x] 6.3 Modify server to support mock mode
    - Update `toystore-backend/src/server.ts`
    - Add MOCK_MODE environment variable or CLI flag support
    - Conditionally use mock router or real router based on mode
    - _Bug_Condition: Backend requires full database stack_
    - _Expected_Behavior: Can run with MOCK_MODE=true_
    - _Preservation: Real database mode still works_
    - _Requirements: 2.5, 2.6_

  - [x] 6.4 Add npm scripts for mock mode
    - Add "dev:mock" script: MOCK_MODE=true ts-node src/server.ts
    - Add "start:mock" script: MOCK_MODE=true node dist/server.js
    - Update package.json
    - _Bug_Condition: Complex setup required to start backend_
    - _Expected_Behavior: Single command to start in mock mode_
    - _Preservation: Existing scripts remain unchanged_
    - _Requirements: 2.5, 2.6_

  - [x] 6.5 Update documentation
    - Add README section explaining mock mode
    - Provide quick start guide with mock mode
    - Document differences between mock and real mode
    - _Requirements: 2.5, 2.6_

  - [ ] 6.6 Verify backend bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Backend Mock Mode
    - **IMPORTANT**: Re-run the SAME test from task 2 - do NOT write a new test
    - The test from task 2 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 2
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: Expected Behavior Properties from design_

  - [ ] 6.7 Verify backend preservation tests still pass
    - **Property 2: Preservation** - Authentication and API Functionality
    - **IMPORTANT**: Re-run the SAME tests from tasks 3 and 4 - do NOT write new tests
    - Run preservation property tests from steps 3 and 4
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all tests still pass after fix (no regressions)

## Phase 4: Checkpoint

- [x] 7. Checkpoint - Ensure all tests pass
  - Run all bug condition exploration tests - should PASS
  - Run all preservation tests - should PASS
  - Verify network connectivity fix works on different networks
  - Verify backend starts in mock mode within 5 seconds
  - Verify all API endpoints work in mock mode
  - Ensure all tests pass, ask the user if questions arise.