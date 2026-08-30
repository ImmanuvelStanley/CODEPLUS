/**
 * Advanced Multi-Pass Language Detection Engine for Codeplus.
 * Analyzes syntax fingerprints, keywords, shebangs, comment styles, and structural markers.
 */

const LANGUAGE_RULES = [
  {
    id: 'php',
    patterns: [
      /<\?php/i,
      /\$[a-zA-Z_\x7f-\xff][a-zA-Z0-9_\x7f-\xff]*\s*=/i,
      /\bfunction\s+\w+\s*\([^)]*\)\s*:\s*(?:void|string|int|float|bool|array)/i,
      /\b->(?:prepare|execute|query|fetch)\b/i,
      /\b(echo|print_r|var_dump|require_once|include_once)\b/i,
      /\bnamespace\s+[A-Za-z0-9_\\]+;/i,
    ],
    weight: 25,
  },
  {
    id: 'sql',
    patterns: [
      /^\s*(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE)\b/im,
      /\bFROM\s+[a-zA-Z0-9_.]+\s+(?:WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|LIMIT|INNER\s+JOIN|LEFT\s+JOIN)\b/i,
      /\b(?:PRIMARY\s+KEY|FOREIGN\s+KEY|REFERENCES|VARCHAR|BIGINT|DECIMAL|BOOLEAN|DEFAULT\s+NULL)\b/i,
    ],
    weight: 25,
  },
  {
    id: 'shell',
    patterns: [
      /^#!\/(?:usr\/)?bin\/(?:bash|sh|zsh)/m,
      /\bif\s+\[\s+.*\s+\];\s*then\b/m,
      /\b(chmod\s+[0-9]{3}|chown\s+|grep\s+-|awk\s+'|sed\s+'|echo\s+"\$\w+")/i,
      /\bfi\b|\bdone\b|\besac\b/m,
    ],
    weight: 25,
  },
  {
    id: 'rust',
    patterns: [
      /\bfn\s+[a-z0-9_]+\s*\([^)]*\)\s*(?:->\s*[^\{]+)?\s*\{/i,
      /\b(pub\s+fn|pub\s+struct|pub\s+enum|impl\s+[A-Za-z0-9_]+|impl<[^>]+>)\b/,
      /\bprintln!\s*\(|\bvec!\s*\[|\bformat!\s*\(|\bpanic!\s*\(/,
      /\blet\s+mut\s+[a-z0-9_]+/,
      /\bmatch\s+[a-z0-9_.]+\s*\{/i,
      /\b(Option<|Result<|Some\(|Ok\(|Err\()/,
    ],
    weight: 20,
  },
  {
    id: 'go',
    patterns: [
      /\bpackage\s+[a-z0-9_]+\b/,
      /\bfunc\s+(?:\([^)]+\)\s*)?[A-Z0-9_a-z]+\s*\([^)]*\)\s*(?:\([^)]+\)|[A-Za-z0-9_*]+)?\s*\{/,
      /\bimport\s+(?:\([^)]+\)|"[^"]+")/,
      /\bfmt\.(?:Println|Printf|Sprintf|Errorf)\b/,
      /\btype\s+[A-Za-z0-9_]+\s+struct\s*\{/,
      /\b(make\(|append\(|go\s+func\(|chan\s+[A-Za-z0-9_]+)/,
    ],
    weight: 20,
  },
  {
    id: 'python',
    patterns: [
      /\bdef\s+[a-zA-Z0-9_]+\s*\([^)]*\)\s*:/,
      /\bclass\s+[a-zA-Z0-9_]+(?:\([^)]*\))?\s*:/,
      /\b(import\s+[a-zA-Z0-9_.]+|from\s+[a-zA-Z0-9_.]+\s+import)/,
      /\belif\s+.*:/,
      /\bif\s+__name__\s*==\s*['"]__main__['"]:/,
      /\b(print\(|len\(|range\(|enumerate\(|isinstance\()/,
      /"""[\s\S]*?"""|'''[\s\S]*?'''/,
      /\bself\.[a-zA-Z0-9_]+\s*=/,
    ],
    weight: 18,
  },
  {
    id: 'java',
    patterns: [
      /\bpublic\s+(?:static\s+)?(?:final\s+)?class\s+[A-Za-z0-9_]+/,
      /\bpublic\s+static\s+void\s+main\s*\(\s*String\s*\[\s*\]\s*[a-zA-Z0-9_]+\s*\)/,
      /\bSystem\.(?:out|err)\.(?:println|print|printf)\b/,
      /\bimport\s+java\.[a-zA-Z0-9_.*]+;/,
      /\b(?:List|Map|Set|ArrayList|HashMap|HashSet)<[A-Za-z0-9_,\s<>]+>\s+[a-zA-Z0-9_]+\s*=/,
      /@(?:Override|Autowired|Service|Component|RestController|Getter|Setter|Test)\b/,
      /\bthrows\s+[A-Za-z0-9_]+Exception\b/,
    ],
    weight: 20,
  },
  {
    id: 'cpp',
    patterns: [
      /#include\s*<[a-zA-Z0-9_.]+>/,
      /\bstd::(?:cout|cin|cerr|endl|vector|string|map|unordered_map|shared_ptr|unique_ptr)\b/,
      /\bcout\s*<<|\bcin\s*>>/,
      /\bclass\s+[A-Za-z0-9_]+\s*:\s*public\s+[A-Za-z0-9_]+/,
      /\btemplate\s*<\s*typename\s+[A-Za-z0-9_]+\s*>/,
      /\bnullptr\b|\bconstexpr\b|\bauto\s+[a-zA-Z0-9_]+\s*=/,
    ],
    weight: 20,
  },
  {
    id: 'c',
    patterns: [
      /#include\s*<stdio\.h>|#include\s*<stdlib\.h>|#include\s*<string\.h>/,
      /\bprintf\s*\(|\bscanf\s*\(|\bmalloc\s*\(|\bfree\s*\(/,
      /\btypedef\s+struct\s+[A-Za-z0-9_]*\s*\{/,
      /\bint\s+main\s*\(\s*(?:void|int\s+argc\s*,\s*char\s*\*\s*argv\[\])\s*\)/,
    ],
    weight: 20,
  },
  {
    id: 'csharp',
    patterns: [
      /\busing\s+System(?:\.[A-Za-z0-9_]+)*;/,
      /\bnamespace\s+[A-Za-z0-9_.]+/,
      /\bConsole\.(?:WriteLine|Write|ReadLine)\b/,
      /\bpublic\s+(?:async\s+)?Task(?:<[^>]+>)?\s+[A-Za-z0-9_]+\s*\(/,
      /\bpublic\s+[A-Za-z0-9_<>\[\]]+\s+[A-Za-z0-9_]+\s*\{\s*get;\s*set;\s*\}/,
      /\bvar\s+[a-zA-Z0-9_]+\s*=\s*new\s+[A-Za-z0-9_<>]+(?:\(\)|\[\])/,
    ],
    weight: 20,
  },
  {
    id: 'typescript',
    patterns: [
      /\binterface\s+[A-Za-z0-9_]+(?:<[^>]+>)?\s*\{/,
      /\btype\s+[A-Za-z0-9_]+(?:<[^>]+>)?\s*=\s*[^;]+;/,
      /:\s*(?:string|number|boolean|any|void|unknown|never|Record<[^>]+>|Array<[^>]+>)(?:\[\])?\s*[,=;)\{]/,
      /\bas\s+[A-Za-z0-9_<>]+/,
      /\bimport\s+type\s+/,
      /<[A-Za-z0-9_]+>\s*\(/,
    ],
    weight: 18,
  },
  {
    id: 'javascript',
    patterns: [
      /\bconst\s+[a-zA-Z0-9_$]+\s*=|\blet\s+[a-zA-Z0-9_$]+\s*=|\bvar\s+[a-zA-Z0-9_$]+\s*=/,
      /\bfunction\s+[a-zA-Z0-9_$]*\s*\([^)]*\)\s*\{/,
      /\bconsole\.(?:log|warn|error|info|table)\s*\(/,
      /\bimport\s+(?:\{[^}]+\}|[A-Za-z0-9_$]+)\s+from\s+['"][^'"]+['"]/,
      /\bexport\s+(?:default\s+)?(?:function|class|const|let)\b/,
      /\bdocument\.(?:getElementById|querySelector|createElement)\b/,
      /\bwindow\.[a-zA-Z0-9_$]+/,
      /\bPromise\.(?:resolve|reject|all|race)\b/,
      /\basync\s+function|\basync\s*\([^)]*\)\s*=>|\bawait\s+[a-zA-Z0-9_$]+/,
      /\.map\s*\(\s*\(|\.filter\s*\(\s*\(|\.reduce\s*\(\s*\(/,
    ],
    weight: 15,
  },
  {
    id: 'ruby',
    patterns: [
      /\bdef\s+[a-zA-Z0-9_!?]+(?:\([^)]*\))?\s*(?:\n|;)/,
      /\b(attr_accessor|attr_reader|attr_writer)\s+:[a-zA-Z0-9_]+/,
      /\bclass\s+[A-Z][a-zA-Z0-9_]*(?:\s*<\s*[A-Z][a-zA-Z0-9_]*)?/,
      /\bputs\s+["']|\bp\s+["']|\bprint\s+["']/,
      /\brequire\s+['"][a-zA-Z0-9_\-\/]+['"]/,
      /\bdo\s*\|[^|]*\|\s*(?:\n|;)/,
    ],
    weight: 18,
  },
  {
    id: 'swift',
    patterns: [
      /\bimport\s+(?:UIKit|SwiftUI|Foundation|Cocoa)\b/,
      /\bfunc\s+[a-zA-Z0-9_]+\s*\([^)]*\)\s*(?:->\s*[^\{]+)?\s*\{/,
      /\bvar\s+[a-zA-Z0-9_]+\s*:\s*[A-Z][a-zA-Z0-9_]*/,
      /\bguard\s+let\s+[a-zA-Z0-9_]+\s*=/i,
      /\bstruct\s+[A-Za-z0-9_]+\s*:\s*(?:View|Codable|Equatable)/,
      /\\\(.*?\)/, // String interpolation
    ],
    weight: 20,
  },
  {
    id: 'kotlin',
    patterns: [
      /\bfun\s+[a-zA-Z0-9_]+\s*\([^)]*\)\s*(?::\s*[A-Za-z0-9_<>,]+)?\s*\{/,
      /\bval\s+[a-zA-Z0-9_]+(?:\s*:\s*[A-Za-z0-9_<>,]+)?\s*=/,
      /\bdata\s+class\s+[A-Za-z0-9_]+/,
      /\bcompanion\s+object\b/,
      /\bprintln\s*\(/,
      /\bimport\s+kotlin\.[a-zA-Z0-9_.*]+/,
    ],
    weight: 20,
  },
  {
    id: 'scala',
    patterns: [
      /\bdef\s+[a-zA-Z0-9_]+\s*\([^)]*\)\s*:\s*[A-Za-z0-9_<>,]+\s*=/,
      /\bcase\s+class\s+[A-Za-z0-9_]+/,
      /\bobject\s+[A-Za-z0-9_]+\s+extends\s+App/,
      /\bval\s+[a-zA-Z0-9_]+(?:\s*:\s*[A-Za-z0-9_<>,]+)?\s*=/,
      /\s*=>\s*\{/,
    ],
    weight: 20,
  },
  {
    id: 'dart',
    patterns: [
      /\bimport\s+'package:flutter\/[a-zA-Z0-9_.]+\.dart';/,
      /\bclass\s+[A-Za-z0-9_]+\s+extends\s+(?:StatelessWidget|StatefulWidget|State<[^>]+>)/,
      /\bWidget\s+build\s*\(\s*BuildContext\s+context\s*\)/,
      /\bfinal\s+[A-Za-z0-9_<>\[\]]+\s+[a-zA-Z0-9_]+\s*=/,
      /\brequired\s+this\.[a-zA-Z0-9_]+/,
    ],
    weight: 20,
  },
  {
    id: 'r',
    patterns: [
      /[a-zA-Z0-9_.]+\s*<-\s*function\s*\(/,
      /\b(library|require)\s*\([a-zA-Z0-9_.]+\)/,
      /\b(ggplot|geom_point|geom_line|aes|data\.frame|read\.csv|summary)\s*\(/,
      /[a-zA-Z0-9_.]+\s*<-\s*/,
    ],
    weight: 20,
  },
  {
    id: 'lua',
    patterns: [
      /\bfunction\s+(?:[a-zA-Z0-9_]+[:.])?[a-zA-Z0-9_]+\s*\([^)]*\)/,
      /\blocal\s+[a-zA-Z0-9_]+\s*=/,
      /\bthen\b[\s\S]*?\bend\b/,
      /\b(setmetatable|getmetatable|io\.write|math\.floor)\s*\(/,
      /--\[\[[\s\S]*?\]\]/,
    ],
    weight: 20,
  },
];

/**
 * Detect language with high confidence.
 * Returns { id, score, confidence } or null if indeterminate.
 */
export function autoDetectLanguage(code, fileName = '') {
  if (!code || typeof code !== 'string') return null;
  const text = code.trim();
  if (text.length < 5) return null;

  // 1. Check file extension first if available
  if (fileName) {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const extMap = {
      py: 'python', js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
      ts: 'typescript', tsx: 'typescript', java: 'java', cpp: 'cpp', cc: 'cpp', cxx: 'cpp',
      hpp: 'cpp', h: 'cpp', c: 'c', cs: 'csharp', go: 'go', rs: 'rust', rb: 'ruby',
      php: 'php', swift: 'swift', kt: 'kotlin', kts: 'kotlin', scala: 'scala', sc: 'scala',
      r: 'r', sql: 'sql', sh: 'shell', bash: 'shell', zsh: 'shell', dart: 'dart', lua: 'lua',
    };
    if (ext && extMap[ext]) {
      return { id: extMap[ext], confidence: 0.99, reason: 'File extension match' };
    }
  }

  // 2. Score against syntax patterns
  const scores = {};

  for (const rule of LANGUAGE_RULES) {
    let score = 0;
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) {
        score += rule.weight;
      }
    }
    if (score > 0) {
      scores[rule.id] = (scores[rule.id] || 0) + score;
    }
  }

  // Handle TypeScript vs JavaScript disambiguation
  if (scores.typescript && scores.typescript >= 18) {
    scores.javascript = (scores.javascript || 0) - 10;
  }

  // Handle C vs C++ disambiguation
  if (scores.cpp && scores.cpp >= 20) {
    scores.c = (scores.c || 0) - 15;
  }

  // Handle Java vs C# disambiguation
  if (scores.csharp && /using\s+System;/i.test(text)) {
    scores.java = 0;
  }
  if (scores.java && /public\s+static\s+void\s+main\s*\(\s*String\s*\[\s*\]/i.test(text)) {
    scores.csharp = 0;
  }

  let bestLang = null;
  let highestScore = 0;

  for (const [langId, score] of Object.entries(scores)) {
    if (score > highestScore) {
      highestScore = score;
      bestLang = langId;
    }
  }

  if (bestLang && highestScore >= 15) {
    return {
      id: bestLang,
      score: highestScore,
      confidence: Math.min(highestScore / 50, 0.98),
    };
  }

  return null;
}
