#!/bin/bash
# Test script for Plugin System API (T-05)

set -e

API_URL="http://localhost:4000"

echo "=== Plugin System API Tests ==="
echo ""

# Login as admin
echo "1. Logging in as admin..."
ADMIN_TOKEN=$(curl -s -X POST "$API_URL/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@webswiftai.local","password":"admin123!"}' \
  | jq -r '.data.accessToken')

if [ -z "$ADMIN_TOKEN" ] || [ "$ADMIN_TOKEN" = "null" ]; then
  echo "❌ Failed to get admin token"
  exit 1
fi
echo "✓ Admin token obtained"
echo ""

# Test 1: GET /api/v1/admin/plugins
echo "2. Testing GET /api/v1/admin/plugins..."
PLUGINS_RESPONSE=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "$API_URL/api/v1/admin/plugins")

PLUGIN_COUNT=$(echo "$PLUGINS_RESPONSE" | jq '.data | length')
echo "   Found $PLUGIN_COUNT plugins"

if [ "$PLUGIN_COUNT" -lt 3 ]; then
  echo "❌ Expected at least 3 plugins (Stripe, PayPal, Bank Transfer)"
  exit 1
fi
echo "✓ Plugins list retrieved"
echo ""

# Test 2: PUT /api/v1/admin/plugins/:slug/config - Save Stripe config
echo "3. Testing PUT /api/v1/admin/plugins/stripe/config..."
CONFIG_RESPONSE=$(curl -s -X PUT "$API_URL/api/v1/admin/plugins/stripe/config" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "publishable_key": "pk_test_123456789",
    "secret_key": "sk_test_secret_key_value",
    "webhook_secret": "whsec_test_webhook_secret"
  }')

CONFIG_STATUS=$(echo "$CONFIG_RESPONSE" | jq -r '.data.slug // empty')
if [ "$CONFIG_STATUS" != "stripe" ]; then
  echo "❌ Failed to save config"
  echo "$CONFIG_RESPONSE" | jq '.'
  exit 1
fi

# Verify sensitive fields are masked
SECRET_KEY=$(echo "$CONFIG_RESPONSE" | jq -r '.data.config.secret_key')
if [ "$SECRET_KEY" != "****" ]; then
  echo "❌ Sensitive field not masked (expected ****, got $SECRET_KEY)"
  exit 1
fi
echo "✓ Config saved and sensitive fields masked"
echo ""

# Test 3: Verify config is encrypted in GET response
echo "4. Verifying GET /api/v1/admin/plugins returns masked sensitive fields..."
PLUGINS_AFTER_CONFIG=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "$API_URL/api/v1/admin/plugins")

STRIPE_SECRET=$(echo "$PLUGINS_AFTER_CONFIG" | jq -r '.data[] | select(.slug=="stripe") | .config.secret_key')
if [ "$STRIPE_SECRET" != "****" ]; then
  echo "❌ Sensitive field not masked in GET response"
  exit 1
fi
echo "✓ Sensitive fields masked in GET response"
echo ""

# Test 4: PUT /api/v1/admin/plugins/:slug/toggle - Try to activate without complete config
echo "5. Testing toggle activation with incomplete config (should fail)..."
# First, save incomplete config for PayPal
curl -s -X PUT "$API_URL/api/v1/admin/plugins/paypal/config" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"client_id": "test_client_id"}' > /dev/null

TOGGLE_FAIL_RESPONSE=$(curl -s -X PUT "$API_URL/api/v1/admin/plugins/paypal/toggle" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": true}')

ERROR_CODE=$(echo "$TOGGLE_FAIL_RESPONSE" | jq -r '.error.code // empty')
if [ "$ERROR_CODE" != "plugin/config-incomplete" ]; then
  echo "❌ Expected plugin/config-incomplete error, got: $ERROR_CODE"
  echo "$TOGGLE_FAIL_RESPONSE" | jq '.'
  exit 1
fi
echo "✓ Activation blocked for incomplete config"
echo ""

# Test 5: Complete PayPal config and activate
echo "6. Testing toggle activation with complete config..."
curl -s -X PUT "$API_URL/api/v1/admin/plugins/paypal/config" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "test_client_id",
    "client_secret": "test_client_secret",
    "mode": "sandbox"
  }' > /dev/null

TOGGLE_SUCCESS_RESPONSE=$(curl -s -X PUT "$API_URL/api/v1/admin/plugins/paypal/toggle" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": true}')

PLUGIN_STATUS=$(echo "$TOGGLE_SUCCESS_RESPONSE" | jq -r '.data.status')
if [ "$PLUGIN_STATUS" != "active" ]; then
  echo "❌ Failed to activate plugin"
  echo "$TOGGLE_SUCCESS_RESPONSE" | jq '.'
  exit 1
fi
echo "✓ Plugin activated successfully"
echo ""

# Test 6: Deactivate plugin
echo "7. Testing plugin deactivation..."
DEACTIVATE_RESPONSE=$(curl -s -X PUT "$API_URL/api/v1/admin/plugins/paypal/toggle" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": false}')

PLUGIN_STATUS=$(echo "$DEACTIVATE_RESPONSE" | jq -r '.data.status')
if [ "$PLUGIN_STATUS" != "inactive" ]; then
  echo "❌ Failed to deactivate plugin"
  exit 1
fi
echo "✓ Plugin deactivated successfully"
echo ""

# Test 7: Activate Stripe plugin (for subsequent tests)
echo "8. Activating Stripe plugin..."
curl -s -X PUT "$API_URL/api/v1/admin/plugins/stripe/toggle" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"active": true}' > /dev/null
echo "✓ Stripe plugin activated"
echo ""

echo "=== All Plugin API Tests Passed ✓ ==="
