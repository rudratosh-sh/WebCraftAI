#!/bin/bash
# Test script for Admin Plans API (Task T-03)
# Run this after starting docker-compose up -d

set -e

echo "=== Testing Admin Plans API ==="
echo ""

# Get admin token
echo "1. Getting admin token..."
ADMIN_TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

if [ -z "$ADMIN_TOKEN" ] || [ "$ADMIN_TOKEN" = "null" ]; then
  echo "❌ Failed to get admin token"
  exit 1
fi
echo "✅ Got admin token"
echo ""

# Test 1: GET /admin/plans - should return plans ordered by sortOrder
echo "2. Testing GET /admin/plans..."
PLANS=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:4000/api/v1/admin/plans)
PLAN_COUNT=$(echo "$PLANS" | jq '.data | length')
FIRST_SORT=$(echo "$PLANS" | jq -r '.data[0].sortOrder')
SECOND_SORT=$(echo "$PLANS" | jq -r '.data[1].sortOrder')

if [ "$PLAN_COUNT" -ge 3 ] && [ "$FIRST_SORT" -le "$SECOND_SORT" ]; then
  echo "✅ Plans returned and ordered by sortOrder"
else
  echo "❌ Plans not properly ordered"
  echo "$PLANS" | jq .
fi
echo ""

# Test 2: POST /admin/plans - create new plan
echo "3. Testing POST /admin/plans (create)..."
NEW_PLAN=$(curl -s -X POST http://localhost:4000/api/v1/admin/plans \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Plan",
    "slug": "test-plan",
    "price": 49.99,
    "billingPeriod": "monthly",
    "monthlyBuildCredits": 100000,
    "isActive": true,
    "sortOrder": 10,
    "features": ["Feature 1", "Feature 2"]
  }')

NEW_PLAN_ID=$(echo "$NEW_PLAN" | jq -r '.data.id')
if [ -n "$NEW_PLAN_ID" ] && [ "$NEW_PLAN_ID" != "null" ]; then
  echo "✅ Plan created with ID: $NEW_PLAN_ID"
else
  echo "❌ Failed to create plan"
  echo "$NEW_PLAN" | jq .
fi
echo ""

# Test 3: POST /admin/plans with duplicate slug - should return plan/slug-taken
echo "4. Testing POST /admin/plans (duplicate slug)..."
DUPLICATE=$(curl -s -X POST http://localhost:4000/api/v1/admin/plans \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Another Test",
    "slug": "test-plan",
    "price": 29.99,
    "billingPeriod": "monthly",
    "monthlyBuildCredits": 50000
  }')

ERROR_CODE=$(echo "$DUPLICATE" | jq -r '.error.code')
if [ "$ERROR_CODE" = "plan/slug-taken" ]; then
  echo "✅ Duplicate slug rejected with correct error code"
else
  echo "❌ Expected plan/slug-taken error"
  echo "$DUPLICATE" | jq .
fi
echo ""

# Test 4: PUT /admin/plans/reorder - bulk update sortOrder
echo "5. Testing PUT /admin/plans/reorder..."
REORDER=$(curl -s -X PUT http://localhost:4000/api/v1/admin/plans/reorder \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "[{\"id\":$NEW_PLAN_ID,\"sortOrder\":5}]")

REORDER_SUCCESS=$(echo "$REORDER" | jq -r '.success')
if [ "$REORDER_SUCCESS" = "true" ]; then
  echo "✅ Reorder successful"
else
  echo "❌ Reorder failed"
  echo "$REORDER" | jq .
fi
echo ""

# Test 5: POST /admin/plans/:id/templates - assign template
echo "6. Testing POST /admin/plans/:id/templates..."
TEMPLATE_ID=$(psql -h localhost -U webswiftai -d webswiftai_dev -t \
  -c "SELECT id FROM templates WHERE slug='blank' LIMIT 1;" | xargs)

if [ -n "$TEMPLATE_ID" ]; then
  ASSIGN=$(curl -s -X POST http://localhost:4000/api/v1/admin/plans/$NEW_PLAN_ID/templates \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"templateId\":$TEMPLATE_ID}")
  
  ASSIGN_PLAN_ID=$(echo "$ASSIGN" | jq -r '.data.planId')
  if [ "$ASSIGN_PLAN_ID" = "$NEW_PLAN_ID" ]; then
    echo "✅ Template assigned successfully"
  else
    echo "❌ Template assignment failed"
    echo "$ASSIGN" | jq .
  fi
else
  echo "⚠️  No template found to test assignment"
fi
echo ""

# Test 6: DELETE /admin/plans/:id - should succeed (no active subscriptions)
echo "7. Testing DELETE /admin/plans/:id (no subscriptions)..."
DELETE_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE \
  http://localhost:4000/api/v1/admin/plans/$NEW_PLAN_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN")

if [ "$DELETE_STATUS" = "204" ]; then
  echo "✅ Plan deleted successfully (204)"
else
  echo "❌ Expected 204, got $DELETE_STATUS"
fi
echo ""

# Test 7: Create plan with active subscription and try to delete
echo "8. Testing DELETE with active subscriptions..."
# Create a test plan
TEST_PLAN=$(curl -s -X POST http://localhost:4000/api/v1/admin/plans \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Delete Test Plan",
    "slug": "delete-test",
    "price": 19.99,
    "billingPeriod": "monthly",
    "monthlyBuildCredits": 25000
  }')
TEST_PLAN_ID=$(echo "$TEST_PLAN" | jq -r '.data.id')

# Create a subscription for this plan
psql -h localhost -U webswiftai -d webswiftai_dev -c \
  "INSERT INTO subscriptions (\"userId\", \"planId\", status, amount) 
   VALUES (1, $TEST_PLAN_ID, 'active', 19.99);" > /dev/null 2>&1

# Try to delete - should fail
DELETE_WITH_SUB=$(curl -s -X DELETE \
  http://localhost:4000/api/v1/admin/plans/$TEST_PLAN_ID \
  -H "Authorization: Bearer $ADMIN_TOKEN")

ERROR_CODE=$(echo "$DELETE_WITH_SUB" | jq -r '.error.code')
if [ "$ERROR_CODE" = "plan/has_active_subscriptions" ]; then
  echo "✅ Delete blocked with correct error code"
else
  echo "❌ Expected plan/has_active_subscriptions error"
  echo "$DELETE_WITH_SUB" | jq .
fi

# Cleanup
psql -h localhost -U webswiftai -d webswiftai_dev -c \
  "DELETE FROM subscriptions WHERE \"planId\" = $TEST_PLAN_ID;" > /dev/null 2>&1
psql -h localhost -U webswiftai -d webswiftai_dev -c \
  "DELETE FROM plans WHERE id = $TEST_PLAN_ID;" > /dev/null 2>&1

echo ""
echo "=== All tests completed ==="
