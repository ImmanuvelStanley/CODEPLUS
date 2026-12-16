export const PRESET_SNIPPETS = {
  security: {
    language: 'javascript',
    reviewMode: 'security',
    label: 'Loaded Security Audit Sample (JS)',
    code: `// Express.js API Endpoint with Security Vulnerabilities
const express = require('express');
const app = express();

app.post('/api/users/profile', async (req, res) => {
  const { username, role } = req.body;
  
  // Vulnerability 1: SQL Injection via direct concatenation
  const query = "SELECT * FROM users WHERE username = '" + username + "'";
  const user = await db.query(query);
  
  // Vulnerability 2: Insecure Privilege Escalation without authorization checks
  if (role) {
    await db.query("UPDATE users SET role = '" + role + "' WHERE username = '" + username + "'");
  }
  
  // Vulnerability 3: Reflected XSS payload in HTML response
  res.send("<h1>Welcome " + username + "</h1>");
});`
  },
  performance: {
    language: 'python',
    reviewMode: 'performance',
    label: 'Loaded Big-O Performance Sample (Python)',
    code: `# Inefficient Duplicate Detection with Quadratic O(N^2) Complexity
def find_duplicate_transactions(transactions):
    duplicates = []
    
    # Nested iteration over large list - High CPU & time complexity
    for i in range(len(transactions)):
        for j in range(i + 1, len(transactions)):
            if transactions[i]['id'] == transactions[j]['id']:
                # Redundant linear search in array
                if transactions[i] not in duplicates:
                    duplicates.append(transactions[i])
                    
    return duplicates

# Sample transaction stream
sample_data = [{'id': i % 500, 'amount': 100.0} for i in range(2000)]
print(f"Duplicates found: {len(find_duplicate_transactions(sample_data))}")`
  },
  'clean-code': {
    language: 'typescript',
    reviewMode: 'clean-code',
    label: 'Loaded Clean Architecture Sample (TypeScript)',
    code: `// Monolithic Order Processor violating Single Responsibility & Open-Closed Principles
interface OrderRequest {
  orderId: string;
  userEmail: string;
  items: Array<{ id: string; price: number; quantity: number }>;
  paymentMethod: 'stripe' | 'paypal';
}

export async function processCustomerOrder(request: OrderRequest) {
  // Logic mixing validation, pricing calculation, discount rules, payment and notifications
  if (!request.userEmail || !request.items.length) {
    throw new Error("Invalid order data");
  }

  let subtotal = 0;
  for (const item of request.items) {
    subtotal += item.price * item.quantity;
  }

  // Hardcoded business discount logic
  let discount = 0;
  if (subtotal > 200) discount = subtotal * 0.15;
  const tax = (subtotal - discount) * 0.08;
  const total = subtotal - discount + tax;

  // Unhandled payment gateway routing without abstractions
  if (request.paymentMethod === 'stripe') {
    console.log("Charging via Stripe:", total);
  } else {
    console.log("Charging via PayPal:", total);
  }

  return { success: true, finalAmount: total };
}`
  },
  'test-generation': {
    language: 'java',
    reviewMode: 'test-generation',
    label: 'Loaded Unit Test Suite Sample (Java)',
    code: `// Business Logic Class: Tiered Loyalty Discount Calculator
public class LoyaltyDiscountCalculator {

    public double calculateDiscount(double orderTotal, String tier, int customerTenureMonths) {
        if (orderTotal < 0) {
            throw new IllegalArgumentException("Order total cannot be negative");
        }

        double rate = 0.0;
        if ("PLATINUM".equalsIgnoreCase(tier)) {
            rate = 0.20;
        } else if ("GOLD".equalsIgnoreCase(tier)) {
            rate = 0.12;
        } else if ("SILVER".equalsIgnoreCase(tier)) {
            rate = 0.05;
        }

        // Additional tenure bonus for long-time customers
        if (customerTenureMonths >= 24) {
            rate += 0.05;
        }

        // Cap maximum discount at 25%
        rate = Math.min(rate, 0.25);
        return orderTotal * rate;
    }
}`
  }
};
