import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { go } from '@codemirror/lang-go';
import { rust } from '@codemirror/lang-rust';
import { php } from '@codemirror/lang-php';
import { sql } from '@codemirror/lang-sql';
import { json } from '@codemirror/lang-json';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';

/**
 * All supported languages with display info, CodeMirror extensions, and sample code snippets.
 */
export const LANGUAGES = [
  {
    id: 'python',
    label: 'Python',
    extension: python,
    sampleCode: `# Python Code Example
def fibonacci(n):
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    elif n == 2:
        return [0, 1]
    
    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[i-1] + fib[i-2])
    return fib

# Example execution
result = fibonacci(10)
print(result)
`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    extension: javascript,
    sampleCode: `// JavaScript Code Example
function calculateCartTotal(items, discountCode) {
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        total += items[i].price * items[i].quantity;
    }
    
    if (discountCode === "SAVE10") {
        total = total * 0.9;
    } else if (discountCode === "SAVE20") {
        total = total * 0.8;
    }
    
    return Math.round(total * 100) / 100;
}

const cart = [
    { name: "Laptop", price: 999.99, quantity: 1 },
    { name: "Mouse", price: 29.99, quantity: 2 }
];

console.log(calculateCartTotal(cart, "SAVE10"));
`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    extension: () => javascript({ typescript: true }),
    sampleCode: `// TypeScript Code Example
interface CartItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
}

class ShoppingCart {
    private items: CartItem[] = [];

    public addItem(item: CartItem): void {
        const existing = this.items.find(i => i.id === item.id);
        if (existing) {
            existing.quantity += item.quantity;
        } else {
            this.items.push(item);
        }
    }

    public getTotal(discountPercent: number = 0): number {
        const subtotal = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        return subtotal * (1 - discountPercent / 100);
    }
}

const cart = new ShoppingCart();
cart.addItem({ id: "item-1", name: "Keyboard", price: 89.99, quantity: 1 });
console.log(\`Total: $\${cart.getTotal(10)}\`);
`,
  },
  {
    id: 'java',
    label: 'Java',
    extension: java,
    sampleCode: `// Java Code Example
import java.util.ArrayList;
import java.util.List;

public class UserManager {
    private List<String> users = new ArrayList<>();

    public void addUser(String username) {
        if (username != null && !username.trim().isEmpty()) {
            users.add(username);
        }
    }

    public boolean findUser(String username) {
        for (String user : users) {
            if (user.equalsIgnoreCase(username)) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        UserManager manager = new UserManager();
        manager.addUser("Alice");
        System.out.println("User exists: " + manager.findUser("Alice"));
    }
}
`,
  },
  {
    id: 'cpp',
    label: 'C++',
    extension: cpp,
    sampleCode: `// C++ Code Example
#include <iostream>
#include <vector>

class ArrayUtils {
public:
    static int findMax(const std::vector<int>& numbers) {
        if (numbers.empty()) return -1;
        int maxVal = numbers[0];
        for (size_t i = 1; i < numbers.size(); ++i) {
            if (numbers[i] > maxVal) {
                maxVal = numbers[i];
            }
        }
        return maxVal;
    }
};

int main() {
    std::vector<int> data = {12, 45, 7, 89, 23};
    std::cout << "Max value: " << ArrayUtils::findMax(data) << std::endl;
    return 0;
}
`,
  },
  {
    id: 'c',
    label: 'C',
    extension: cpp,
    sampleCode: `/* C Code Example */
#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int data;
    struct Node* next;
} Node;

Node* createNode(int value) {
    Node* newNode = (Node*)malloc(sizeof(Node));
    if (newNode == NULL) return NULL;
    newNode->data = value;
    newNode->next = NULL;
    return newNode;
}

int main() {
    Node* head = createNode(42);
    if (head != NULL) {
        printf("Node value: %d\\n", head->data);
        free(head);
    }
    return 0;
}
`,
  },
  {
    id: 'csharp',
    label: 'C#',
    extension: java,
    sampleCode: `// C# Code Example
using System;
using System.Collections.Generic;

public class InventoryService
{
    private readonly Dictionary<string, int> _stock = new();

    public void AddStock(string item, int count)
    {
        if (_stock.ContainsKey(item))
            _stock[item] += count;
        else
            _stock[item] = count;
    }

    public int GetStock(string item)
    {
        return _stock.TryGetValue(item, out int count) ? count : 0;
    }
}
`,
  },
  {
    id: 'go',
    label: 'Go',
    extension: go,
    sampleCode: `// Go Code Example
package main

import (
	"errors"
	"fmt"
)

type BankAccount struct {
	Owner   string
	Balance float64
}

func (a *BankAccount) Deposit(amount float64) error {
	if amount <= 0 {
		return errors.New("deposit amount must be positive")
	}
	a.Balance += amount
	return nil
}

func main() {
	acc := &BankAccount{Owner: "Bob", Balance: 100.0}
	_ = acc.Deposit(50.0)
	fmt.Printf("Balance for %s: $%.2f\\n", acc.Owner, acc.Balance)
}
`,
  },
  {
    id: 'rust',
    label: 'Rust',
    extension: rust,
    sampleCode: `// Rust Code Example
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}

fn main() {
    let rect1 = Rectangle { width: 30, height: 50 };
    let rect2 = Rectangle { width: 10, height: 40 };
    println!("Can rect1 hold rect2? {}", rect1.can_hold(&rect2));
}
`,
  },
  {
    id: 'ruby',
    label: 'Ruby',
    extension: python,
    sampleCode: `# Ruby Code Example
class User
  attr_accessor :name, :email

  def initialize(name, email)
    @name = name
    @email = email
  end

  def valid?
    !name.nil? && !email.nil? && email.include?("@")
  end
end

user = User.new("Sarah", "sarah@example.com")
puts "Is user valid? #{user.valid?}"
`,
  },
  {
    id: 'php',
    label: 'PHP',
    extension: php,
    sampleCode: `<?php
// PHP Code Example
class OrderProcessor {
    private array $items = [];

    public function addItem(string $name, float $price): void {
        $this->items[] = ['name' => $name, 'price' => $price];
    }

    public function calculateTotal(): float {
        $total = 0.0;
        foreach ($this->items as $item) {
            $total += $item['price'];
        }
        return $total;
    }
}

$processor = new OrderProcessor();
$processor->addItem("Book", 19.99);
echo "Total Order: $" . $processor->calculateTotal();
`,
  },
  {
    id: 'swift',
    label: 'Swift',
    extension: javascript,
    sampleCode: `// Swift Code Example
struct WeatherForecast {
    var city: String
    var temperatureCelsius: Double
    
    var temperatureFahrenheit: Double {
        return (temperatureCelsius * 9/5) + 32
    }
    
    func summary() -> String {
        return "Weather in \\(city): \\(temperatureCelsius)°C (\\(temperatureFahrenheit)°F)"
    }
}

let forecast = WeatherForecast(city: "San Francisco", temperatureCelsius: 22.0)
print(forecast.summary())
`,
  },
  {
    id: 'kotlin',
    label: 'Kotlin',
    extension: java,
    sampleCode: `// Kotlin Code Example
data class Student(val id: String, val name: String, val score: Int)

class GradeTracker {
    private val students = mutableListOf<Student>()

    fun addStudent(student: Student) {
        students.add(student)
    }

    fun getTopStudents(threshold: Int): List<Student> {
        return students.filter { it.score >= threshold }.sortedByDescending { it.score }
    }
}

fun main() {
    val tracker = GradeTracker()
    tracker.addStudent(Student("1", "Alice", 95))
    println(tracker.getTopStudents(90))
}
`,
  },
  {
    id: 'scala',
    label: 'Scala',
    extension: java,
    sampleCode: `// Scala Code Example
case class Book(title: String, author: String, year: Int)

object LibrarySystem {
  def filterRecentBooks(books: List[Book], sinceYear: Int): List[Book] = {
    books.filter(_.year >= sinceYear)
  }

  def main(args: Array[String]): Unit = {
    val catalog = List(
      Book("Functional Programming", "John Doe", 2021),
      Book("Classic Algorithms", "Jane Smith", 2015)
    )
    val recent = filterRecentBooks(catalog, 2020)
    println(s"Recent books count: \${recent.length}")
  }
}
`,
  },
  {
    id: 'r',
    label: 'R',
    extension: python,
    sampleCode: `# R Code Example
calculate_stats <- function(data_vector) {
  if (length(data_vector) == 0) {
    return(NULL)
  }
  
  mean_val <- mean(data_vector, na.rm = TRUE)
  sd_val <- sd(data_vector, na.rm = TRUE)
  
  list(
    mean = mean_val,
    sd = sd_val,
    count = length(data_vector)
  )
}

scores <- c(88, 92, 79, 95, 84)
stats <- calculate_stats(scores)
print(stats)
`,
  },
  {
    id: 'sql',
    label: 'SQL',
    extension: sql,
    sampleCode: `-- SQL Query Example
SELECT 
    c.customer_id,
    c.first_name,
    c.last_name,
    COUNT(o.order_id) AS total_orders,
    SUM(o.total_amount) AS total_spent
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
WHERE c.status = 'ACTIVE'
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING COUNT(o.order_id) > 0
ORDER BY total_spent DESC
LIMIT 10;
`,
  },
  {
    id: 'shell',
    label: 'Shell/Bash',
    extension: python,
    sampleCode: `#!/bin/bash
# Bash Script Example

LOG_FILE="/var/log/app.log"
OUTPUT_FILE="./summary.log"

if [ ! -f "$LOG_FILE" ]; then
    echo "Error: Log file not found at $LOG_FILE"
    exit 1
fi

echo "=== ERROR REPORT ===" > "$OUTPUT_FILE"
grep -i "ERROR" "$LOG_FILE" | head -n 50 >> "$OUTPUT_FILE"

echo "Report generated at $(date)"
`,
  },
  {
    id: 'dart',
    label: 'Dart',
    extension: javascript,
    sampleCode: `// Dart Code Example
class UserProfile {
  final String id;
  final String username;
  bool isActive;

  UserProfile({required this.id, required this.username, this.isActive = true});

  Map<String, dynamic> toJson() => {
    'id': id,
    'username': username,
    'isActive': isActive,
  };
}

void main() {
  final user = UserProfile(id: 'usr_101', username: 'alex');
  print(user.toJson());
}
`,
  },
  {
    id: 'lua',
    label: 'Lua',
    extension: python,
    sampleCode: `-- Lua Code Example
local Inventory = {}
Inventory.__index = Inventory

function Inventory.new()
    local self = setmetatable({}, Inventory)
    self.items = {}
    return self
end

function Inventory:addItem(name, quantity)
    self.items[name] = (self.items[name] or 0) + quantity
end

local myBag = Inventory.new()
myBag:addItem("Health Potion", 5)
print("Health Potions: " .. myBag.items["Health Potion"])
`,
  },
];

/**
 * Review focus modes with display info.
 */
export const REVIEW_MODES = [
  { id: 'general',         label: 'Code Review',         description: 'Full code quality analysis' },
  { id: 'documentation',   label: 'Doc / README Review', description: 'README, markdown & API docs analysis' },
  { id: 'security',        label: 'Security Audit',      description: 'Vulnerability & OWASP analysis' },
  { id: 'performance',     label: 'Performance',         description: 'Complexity & optimization' },
  { id: 'clean-code',      label: 'Clean Code',          description: 'Readability & best practices' },
  { id: 'test-generation', label: 'Test Generation',     description: 'Unit test case suggestions' },
];

/**
 * Find a language config by ID.
 */
export function getLanguageById(id) {
  return LANGUAGES.find((lang) => lang.id === id) || LANGUAGES[0];
}

/**
 * Find a review mode config by ID.
 */
export function getReviewModeById(id) {
  return REVIEW_MODES.find((mode) => mode.id === id) || REVIEW_MODES[0];
}
