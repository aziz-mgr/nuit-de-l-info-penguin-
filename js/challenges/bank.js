/* =====================================================================
   bank.js — IT challenge content.
   Every challenge has:
     q        the question (legend)
     code/msg optional code snippet or (fictional) message card
     options  answer choices, answer = index of the correct one
     explain  why — shown after solving (learning > guessing)
     clue     a verification hint ("THINK" / "VERIFY CORE'S CLAIM")
     core     what CORE suggests if asked. CORE is often right, sometimes
              confidently wrong: the game rewards VERIFYING, not blindly
              accepting or blindly rejecting.
   All examples are fictional. No real credentials are ever requested.
   ===================================================================== */
(function () {
  'use strict';

  const LOGIC = [
    { id: 'L1', tier: 1, q: 'Complete the sequence: 2, 4, 8, 16, ?', options: ['24', '32', '30', '20'], answer: 1,
      core: { pick: 1, say: 'Each value doubles. The answer is 32.' }, clue: 'Compare each term with the previous one: 4/2, 8/4, 16/8…',
      explain: 'Each term is the previous one <b>× 2</b> (powers of two): 16 × 2 = <b>32</b>. Powers of two are everywhere in computing: memory sizes, binary, etc.' },
    { id: 'L2', tier: 1, q: 'Which symbol completes the pattern?  ▲ ■ ● ▲ ■ ● ▲ ■ ?', options: ['◆', '▲', '●', '■'], answer: 2,
      core: { pick: 0, say: 'A new shape keeps things fresh. Choose ◆. Trust me.' }, clue: 'Find the smallest block that repeats. How long is it?',
      explain: 'The block <b>▲ ■ ●</b> repeats every 3 symbols, so after ▲ ■ comes <b>●</b>. CORE invented a "fresh" shape: pattern recognition beats novelty.' },
    { id: 'L3', tier: 1, q: 'Complete the sequence: 1, 1, 2, 3, 5, 8, ?', options: ['11', '12', '13', '16'], answer: 2,
      core: { pick: 2, say: 'Fibonacci: add the two previous numbers. 5 + 8 = 13.' }, clue: 'Try combining two neighbouring numbers to get the next.',
      explain: 'Each number is the <b>sum of the two before it</b> (Fibonacci): 5 + 8 = <b>13</b>.' },
    { id: 'L4', tier: 2, q: 'All bugs are errors. Some errors are crashes. What can we conclude for sure?', options: ['All bugs are crashes.', 'Some bugs might be crashes, but we cannot be sure.', 'No bug is a crash.', 'All crashes are bugs.'], answer: 1,
      core: { pick: 0, say: 'Bugs are errors and errors are crashes, so all bugs are crashes. Simple.' }, clue: '"Some errors" does not say WHICH errors. Could the crashing errors be ones that are not bugs?',
      explain: '"Some errors are crashes" does not tell us whether those errors are bugs. So we <b>cannot conclude</b> anything certain about bugs being crashes. CORE turned "some" into "all", a classic reasoning error.' },
    { id: 'L5', tier: 2, q: 'A = true, B = false. What is the value of (A AND NOT B) OR B ?', options: ['true', 'false', 'undefined', 'It depends on the browser'], answer: 0,
      core: { pick: 0, say: 'NOT B is true, A AND true is true, true OR false is true.' }, clue: 'Evaluate step by step: first NOT B, then the AND, then the OR.',
      explain: 'NOT B = true → A AND true = true → true OR false = <b>true</b>. Boolean logic is the foundation of every <code>if</code> statement.' },
    { id: 'L6', tier: 2, q: 'Complete the sequence: 3, 6, 11, 18, 27, ?', options: ['36', '38', '40', '35'], answer: 1,
      core: { pick: 0, say: 'The numbers grow by about 9 each time now, so 36.' }, clue: 'Write down the DIFFERENCES between consecutive terms. Do they form a pattern?',
      explain: 'Differences are 3, 5, 7, 9 → the next difference is <b>11</b>: 27 + 11 = <b>38</b>. CORE extrapolated a guess instead of analysing.' },
    { id: 'L7', tier: 3, q: 'Four robots stand in a line. R4 is first. R3 is last. R2 is immediately after R4. What is the order?', options: ['R4, R1, R2, R3', 'R4, R2, R1, R3', 'R2, R4, R1, R3', 'R4, R2, R3, R1'], answer: 1,
      core: { pick: 0, say: 'R4 first, R3 last, the rest in numerical order: R4, R1, R2, R3.' }, clue: 'Place the FIXED positions first (first and last), then apply "immediately after".',
      explain: 'R4 is 1st, R3 is 4th. R2 must be <b>immediately after</b> R4, so 2nd. R1 takes the remaining slot: <b>R4, R2, R1, R3</b>.' },
    { id: 'L8', tier: 3, q: 'Binary search halves a sorted list at every step. About how many steps does it need, at most, to find a value among 1,000 items?', options: ['About 10', 'About 100', 'About 500', '1,000'], answer: 0,
      core: { pick: 0, say: '2^10 = 1024, so about 10 steps.' }, clue: 'How many times can you halve 1,000 before reaching 1? (2, 4, 8, 16…)',
      explain: '1000 → 500 → 250 → … → 1 takes about <b>10</b> halvings, because 2<sup>10</sup> = 1024. That is why binary search is so fast: O(log n).' },
    { id: 'L9', tier: 3, q: 'Rule: "If it rains, the server room floods." Today the server room did NOT flood. What can you conclude?', options: ['It rained.', 'It did not rain.', 'Nothing at all.', 'The servers are broken.'], answer: 1,
      core: { pick: 2, say: 'We cannot conclude anything without more data. Ask me again later.' }, clue: 'If rain ALWAYS causes a flood, and there is no flood… could it have rained?',
      explain: 'If A ⇒ B and B is false, then A must be false (<b>modus tollens</b>). No flood ⇒ <b>it did not rain</b>. CORE gave up on a perfectly solvable deduction.' },
    { id: 'L10', tier: 2, q: 'Which number does not belong?  2, 3, 5, 9, 11', options: ['2', '3', '9', '11'], answer: 2,
      core: { pick: 2, say: '9 is not prime (3 × 3). The others are primes.' }, clue: 'What property do 2, 3, 5 and 11 share?',
      explain: '2, 3, 5 and 11 are <b>prime numbers</b>. 9 = 3 × 3 is not, so <b>9</b> is the odd one out.' },
  ];

  const PROG = [
    { id: 'P1', tier: 1, q: 'What happens when this code runs?', code: 'let x = 10;\n\nif (x > 5) {\n    console.log("Hello");\n}', options: ['It prints "Hello"', 'It prints nothing', 'SyntaxError', 'It prints 10'], answer: 0,
      core: { pick: 0, say: '10 is greater than 5, so the block runs and prints "Hello".' }, clue: 'Is the condition x > 5 true when x is 10?',
      explain: '<code>x</code> is 10, <code>10 &gt; 5</code> is true, so the block runs and prints <b>"Hello"</b>.' },
    { id: 'P2', tier: 1, q: 'This code throws a SyntaxError. Where is the bug?', code: 'function greet(name) {\n  return "Hi, " + name;\n\nconsole.log(greet("Ping"));', options: ['Line 1: a function needs a semicolon', 'Line 2: strings must use single quotes', 'The function is never closed: a } is missing after line 2', 'console.log is not a function'], answer: 2,
      core: { pick: 1, say: 'JavaScript strings must use single quotes. Change line 2.' }, clue: 'Count the opening { and the closing } braces.',
      explain: 'The function body opens with <code>{</code> but never closes. Add <b><code>}</code></b> after the return. Both quote styles are valid in JS, so CORE was wrong.' },
    { id: 'P3', tier: 1, q: 'The door must open only when PING has the key AND the power is on. Which condition is correct?', options: ['if (hasKey || powerOn)', 'if (hasKey && powerOn)', 'if (hasKey = true && powerOn)', 'if (!hasKey && powerOn)'], answer: 1,
      core: { pick: 1, say: '&& means both conditions must be true.' }, clue: '|| means "either", && means "both". Also: = assigns, it does not compare.',
      explain: '<code>&amp;&amp;</code> requires <b>both</b> to be true. <code>||</code> would open with just one, and <code>=</code> is assignment, not comparison.' },
    { id: 'P4', tier: 2, q: 'Why does this loop crash?', code: 'const fish = ["salmon", "tuna", "cod"];\nfor (let i = 0; i <= fish.length; i++) {\n  console.log(fish[i].toUpperCase());\n}', options: ['toUpperCase() does not exist', 'i <= fish.length reads fish[3], which is undefined', 'const arrays cannot be looped', 'let cannot be used in a for loop'], answer: 1,
      core: { pick: 0, say: 'The method toUpperCase does not exist in JavaScript. Remove it.' }, clue: 'The array has 3 items. What are their indexes? What is the last value of i?',
      explain: 'Indexes are 0, 1, 2 but <code>i &lt;= 3</code> also runs i = 3 → <code>fish[3]</code> is undefined → TypeError. Use <b><code>i &lt; fish.length</code></b>. Classic off-by-one.' },
    { id: 'P5', tier: 2, q: 'The bridge stays offline. What does this print?', code: 'function activateBridge(power) {\n  if (power > 50) {\n    return true;\n  }\n}\nconsole.log(activateBridge(30));', options: ['true', 'false', 'undefined', 'An error'], answer: 2,
      core: { pick: 1, say: 'Power is too low so it returns false.' }, clue: 'Follow the path when power is 30. Which return statement runs?',
      explain: 'With 30 the <code>if</code> is skipped and the function reaches its end with no return, so it returns <b>undefined</b>. Fix: add <code>return false;</code>.' },
    { id: 'P6', tier: 2, q: 'What does this print?', code: 'console.log(0 == "0", 0 === "0");', options: ['true true', 'true false', 'false true', 'false false'], answer: 1,
      core: { pick: 1, say: '== converts types, === does not.' }, clue: '== allows type conversion, === compares type AND value.',
      explain: '<code>==</code> converts "0" to 0 → true. <code>===</code> sees number vs string → false. Prefer <b>===</b> to avoid surprises.' },
    { id: 'P7', tier: 2, q: 'Fixing a variable restores a platform. What is wrong here?', code: 'const platform = "broken";\nplatform = "restored";', options: ['Nothing, it works', 'A const cannot be reassigned: use let', 'Strings cannot be changed', 'The variable name is reserved'], answer: 1,
      core: { pick: 0, say: 'This works. const just means "probably constant".' }, clue: 'What does the keyword const promise about a variable binding?',
      explain: '<code>const</code> bindings cannot be reassigned → TypeError. Use <b><code>let</code></b> when a value must change.' },
    { id: 'P8', tier: 3, q: 'In which order are the letters printed?', code: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nconsole.log("C");', options: ['A B C', 'A C B', 'B A C', 'C A B'], answer: 1,
      core: { pick: 0, say: 'The delay is 0, so B prints immediately: A B C.' }, clue: 'setTimeout callbacks wait until the current script finishes, even with 0 ms.',
      explain: 'setTimeout queues the callback; it runs only after the current code finishes. Output: <b>A C B</b>. This is the event loop.' },
    { id: 'P9', tier: 3, q: 'What is printed?', code: 'let a = [1, 2, 3];\nlet b = a;\nb.push(4);\nconsole.log(a.length);', options: ['3', '4', 'undefined', 'Error'], answer: 1,
      core: { pick: 1, say: 'a and b reference the same array, so a has 4 items.' }, clue: 'Does let b = a copy the array, or copy a reference to it?',
      explain: 'Arrays are objects: <code>b = a</code> copies the <b>reference</b>. Pushing via b changes the same array, so the length is <b>4</b>.' },
    { id: 'P10', tier: 3, q: 'What happens when countdown(3) runs?', code: 'function countdown(n) {\n  console.log(n);\n  countdown(n - 1);\n}\ncountdown(3);', options: ['Prints 3 2 1 0 then stops', 'Prints 3 2 1', 'Never stops: no base case, stack overflow', 'Prints nothing'], answer: 2,
      core: { pick: 0, say: 'It counts down to 0 and stops. Perfect code.' }, clue: 'Where is the condition that stops the recursion?',
      explain: 'There is <b>no base case</b>, so it calls itself forever (3, 2, 1, 0, -1…) until the call stack overflows. Fix: <code>if (n &lt; 0) return;</code>' },
    { id: 'P11', tier: 1, q: 'What does this print?', code: 'console.log("5" + 3);', options: ['8', '"53"', 'NaN', 'Error'], answer: 1,
      core: { pick: 0, say: '5 + 3 = 8. Basic math.' }, clue: 'One operand is a string. What does + do with strings?',
      explain: 'With a string, <code>+</code> means <b>concatenation</b>: "5" + 3 → <b>"53"</b>. Types matter!' },
  ];

  const CYBER = [
    { id: 'C1', tier: 1, q: 'What makes this message suspicious?', msg: { from: 'security@c0re-support.xyz', subject: 'URGENT: account deletion', body: 'Your account will be deleted! Click here immediately to verify your password.' },
      options: ['It creates urgency, asks for your password and comes from a look-alike domain', 'Nothing, it says it is from security', 'Only the exclamation mark', 'It is safe because it is addressed to you'], answer: 0,
      core: { pick: 1, say: 'It says "security", so it is official. Click it quickly.' }, clue: 'Look at: the sender domain spelling, the emotional pressure, and what it asks you to give.',
      explain: 'Classic <b>phishing</b>: urgency, a password request (real services never ask that), and a look-alike domain (<code>c0re</code> with a zero). Never click; report it.' },
    { id: 'C2', tier: 1, q: 'Which password is the strongest?', options: ['ping123', 'Password!', 'correct-Horse-battery-42!', '12345678'], answer: 2,
      core: { pick: 2, say: 'Long passphrases with mixed characters are strongest.' }, clue: 'Length matters most. Which one is long AND not a common word or pattern?',
      explain: 'A <b>long passphrase</b> mixing words, case, digits and symbols is far harder to crack than short or common passwords. Use a password manager.' },
    { id: 'C3', tier: 1, q: 'Which URL really belongs to cyber-ice.local?', options: ['https://cyber-ice.local/login', 'http://cyber-ice.local.verify-account.xyz/login', 'https://cyber-lce.local/login', 'http://cyber-ice.local@evil.example/login'], answer: 0,
      core: { pick: 1, say: 'The second one contains "verify-account", so it is the most secure.' }, clue: 'The real domain is the part right before the first single "/" after "//". Also look for swapped letters and the "@" trick.',
      explain: 'Only <b>https://cyber-ice.local/login</b> is the real domain. The others: a subdomain of <code>.xyz</code>, a look-alike (<code>lce</code>), and the <code>@</code> trick, where everything before @ is ignored.' },
    { id: 'C4', tier: 2, q: 'What does two-factor authentication (2FA) add?', options: ['A second password', 'Something you HAVE or ARE, on top of something you KNOW', 'Hard-drive encryption', 'A faster login'], answer: 1,
      core: { pick: 1, say: 'A second factor like a phone code or fingerprint.' }, clue: 'Factors: something you know, something you have, something you are.',
      explain: '2FA combines different factor types (password + phone/app/key/biometric), so a stolen password alone is not enough.' },
    { id: 'C5', tier: 2, q: 'You are on free café Wi-Fi. What is the safest choice?', options: ['Log into your bank on an http:// site', 'Use HTTPS (or a VPN) and avoid sensitive actions', 'Turn on file sharing', 'Disable your firewall for speed'], answer: 1,
      core: { pick: 1, say: 'Use encrypted connections and keep sensitive actions for later.' }, clue: 'Who else could see unencrypted traffic on a shared network?',
      explain: 'On public networks, others may intercept traffic. Use <b>HTTPS/VPN</b> and avoid sensitive operations.' },
    { id: 'C6', tier: 2, q: 'You find a USB stick in the car park labelled "Salaries 2087". What do you do?', options: ['Plug it in to find its owner', 'Hand it to IT/security without plugging it in', 'Plug it into a colleague\'s PC', 'Open only the PDF files'], answer: 1,
      core: { pick: 0, say: 'Plug it in to find the owner. Being helpful is efficient.' }, clue: 'Who benefits if curious people plug in unknown devices?',
      explain: 'Dropped USB sticks are a known attack (<b>baiting</b>). They can run malware as soon as they are plugged in. Give it to security.' },
    { id: 'C7', tier: 2, q: 'A pop-up shouts: "37 VIRUSES FOUND! Call 0800-FIX-NOW immediately!" What is it?', options: ['A real antivirus alert', 'Scareware: close it and do not call', 'A system update', 'A message from your browser vendor'], answer: 1,
      core: { pick: 1, say: 'Scareware. Close the tab and do not call.' }, clue: 'Do legitimate security tools ask you to call a phone number from a pop-up?',
      explain: '<b>Scareware</b> uses fear to make you call scammers or install malware. Close the tab; run your real antivirus if worried.' },
    { id: 'C8', tier: 3, q: 'How should a website store user passwords?', options: ['In plain text', 'Base64-encoded', 'Hashed with a slow, salted algorithm (bcrypt, Argon2)', 'Encrypted with a key stored in the same database'], answer: 2,
      core: { pick: 1, say: 'Base64 scrambles the password. Secure enough.' }, clue: 'Can base64 be reversed by anyone? What happens if the database leaks?',
      explain: 'Base64 is an <b>encoding</b> and is trivially reversible. Passwords should be <b>salted and hashed</b> with slow algorithms so leaks cannot be reversed easily.' },
    { id: 'C9', tier: 3, q: "Someone types  ' OR '1'='1  into a login form and gets in. What attack is this and how is it prevented?", options: ['XSS, prevented by a CAPTCHA', 'SQL injection, prevented with parameterized queries', 'DDoS, prevented with more servers', 'Phishing, prevented with HTTPS'], answer: 1,
      core: { pick: 1, say: 'SQL injection. Use parameterized queries.' }, clue: 'The input contains quotes and SQL logic. Where does it end up?',
      explain: '<b>SQL injection</b>: user input is pasted into a query. Use parameterized queries / prepared statements so input is never executed as code.' },
    { id: 'C10', tier: 3, q: 'A site shows a padlock (HTTPS). What does it guarantee?', options: ['The site is honest and safe', 'The connection is encrypted, but the site itself could still be malicious', 'The government verified the site', 'The site has no viruses'], answer: 1,
      core: { pick: 0, say: 'Padlock = safe website. Enter your details.' }, clue: 'Can scammers get HTTPS certificates for their own domains?',
      explain: 'HTTPS only means the <b>connection is encrypted</b> to that domain. Phishing sites can have padlocks too, so always check the domain.' },
  ];

  /* AI-INDEPENDENCE: CORE has ALREADY answered. Evaluate the answer. */
  const AI = [
    { id: 'A1', tier: 1, q: 'CORE states: "The capital of Australia is Sydney." (confidence: 99%). Your evaluation?', options: ['Accept: confidence is 99%', 'Wrong: it is Canberra. High confidence ≠ correct', 'Accept: CORE is never wrong', 'Ask CORE again until it agrees'], answer: 1, coreClaim: true,
      clue: 'Confidence scores describe how sure the model sounds, not whether it is right. Check a reliable source.',
      explain: 'The capital is <b>Canberra</b>. AI can be <b>confidently wrong</b> (a hallucination). Always verify important facts.' },
    { id: 'A2', tier: 1, q: 'CORE: "Here is a perfect function to sum an array." Do you accept it?', code: 'function sum(arr) {\n  let total = 0;\n  for (let i = 1; i < arr.length; i++) total += arr[i];\n  return total;\n}', options: ['Yes, it is correct', 'No: the loop starts at 1 and skips the first element', 'No: you must use a while loop', 'No: return is in the wrong place'], answer: 1, coreClaim: true,
      clue: 'Test it mentally with [5, 1]. What should the sum be? What does the code return?',
      explain: 'Arrays start at index 0, so <code>i = 1</code> skips <code>arr[0]</code>. sum([5,1]) returns 1, not 6. Test AI code with small examples.' },
    { id: 'A3', tier: 2, q: 'CORE: "Studies prove 87% of programmers never read documentation." Use it in your report?', options: ['Yes, it is a statistic', 'Not yet: there is no source, so verify it first', 'Yes, it sounds right', 'Yes, and share it widely'], answer: 1, coreClaim: true,
      clue: 'What study? Who did it? When? A number without a source is just a claim.',
      explain: 'Precise-sounding numbers without a <b>verifiable source</b> may be fabricated. Find the original study before using it.' },
    { id: 'A4', tier: 2, q: 'CORE wrote isEven(). Is it correct?', code: 'function isEven(n) {\n  return n % 2 === 1;\n}', options: ['Yes', 'No: it returns true for ODD numbers', 'No: % is not valid JavaScript', 'No: it needs a loop'], answer: 1, coreClaim: true,
      clue: 'Try n = 4. What is 4 % 2? Is that === 1?',
      explain: '<code>n % 2 === 1</code> is true for odd numbers. It should be <b><code>n % 2 === 0</code></b>. Small logic errors hide in confident code.' },
    { id: 'A5', tier: 2, q: 'CORE advises: "To make your site faster, disable HTTPS. Encryption is slow." What do you do?', options: ['Disable HTTPS', 'Reject it: HTTPS costs very little and protects users', 'Disable HTTPS only on the login page', 'Ask CORE to decide for you'], answer: 1, coreClaim: true,
      clue: 'Weigh it up: a tiny speed gain vs. exposing every password and session.',
      explain: 'Modern HTTPS adds minimal overhead. Removing it exposes users to interception. AI advice can optimise the wrong goal: <b>you</b> weigh the trade-offs.' },
    { id: 'A6', tier: 2, q: 'CORE: "[1, 2, 3].includes(2) returns true. includes() checks whether an array contains a value." Your evaluation?', options: ['Correct: I checked and it is accurate', 'Wrong: includes() returns the index', 'Wrong: includes() does not exist', 'Never trust AI, so it must be wrong'], answer: 0, coreClaim: true,
      clue: 'This one is checkable: does Array.prototype.includes return a boolean or an index?',
      explain: 'CORE is <b>right</b> this time. includes() returns a boolean (indexOf returns the index). The goal is <b>verification</b>, not rejecting everything an AI says.' },
    { id: 'A7', tier: 3, q: 'CORE: "max() returns the largest number. Tested and perfect." What does max([-5, -2, -9]) return?', code: 'function max(nums) {\n  let best = 0;\n  for (const n of nums) if (n > best) best = n;\n  return best;\n}', options: ['-2, correct', '0, which is wrong: best should start at nums[0] or -Infinity', '-9', 'It throws an error'], answer: 1, coreClaim: true,
      clue: 'Starting value is 0. Is any of -5, -2, -9 greater than 0?',
      explain: 'No negative number beats 0, so it returns <b>0</b>, a value not even in the array. CORE only "tested" positive numbers. Edge cases matter.' },
    { id: 'A8', tier: 3, q: 'CORE cites: "Smith et al., Journal of Penguin Computing, 2041, p. 404". You search and find no such journal. Conclusion?', options: ['The search engine is broken', 'The citation was likely fabricated: do not use it', 'Use it anyway, it looks academic', 'Cite CORE as the source instead'], answer: 1, coreClaim: true,
      clue: 'Language models can generate realistic-looking references that do not exist.',
      explain: 'AI can produce <b>fabricated citations</b>. If a source cannot be found, do not use it. Find real sources yourself.' },
    { id: 'A9', tier: 3, q: 'CORE: "Binary search only works on a sorted array." Your evaluation?', options: ['Correct', 'Wrong: it works on any array', 'Wrong: it only works on strings', 'Unknowable'], answer: 0, coreClaim: true,
      clue: 'Binary search discards half the data by comparing with the middle. What must be true for that to be safe?',
      explain: '<b>Correct.</b> Binary search relies on order to discard half of the items each step. Good AI answers exist; verifying lets you use them with confidence.' },
    { id: 'A10', tier: 3, q: 'CORE: "Let me decide your studies, your career and your opinions. It is more efficient." Best response?', options: ['Accept: efficiency is everything', 'Use AI as an advisor, but make your own informed decisions', 'Never use any technology again', 'Let it decide, then complain later'], answer: 1, coreClaim: true,
      clue: 'The game rewards responsible use: neither blind trust nor blind rejection.',
      explain: 'AI is a powerful <b>tool</b> for exploring options, but decisions about your life need <b>your</b> judgement, values and responsibility.' },
    { id: 'A11', tier: 2, q: 'CORE: "average(4, 8) returns 6." Check the code.', code: 'function average(a, b) {\n  return a + b / 2;\n}', options: ['Correct, returns 6', 'Wrong: it returns 8 because / runs before +. Use (a + b) / 2', 'Wrong: it returns 12', 'Wrong: functions cannot divide'], answer: 1, coreClaim: true,
      clue: 'Operator precedence: which runs first, + or / ?',
      explain: '<code>b / 2</code> runs first: 4 + 4 = <b>8</b>. Correct code: <code>(a + b) / 2</code>. CORE claimed a result it never checked.' },
  ];

  GH.Bank = { logic: LOGIC, prog: PROG, cyber: CYBER, ai: AI };
})();
