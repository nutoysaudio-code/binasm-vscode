const vscode = require('vscode');

function activate(context) {
  console.log('BinASM Language Support extension is now active');

  const diagnosticCollection = vscode.languages.createDiagnosticCollection('binasm');
  context.subscriptions.push(diagnosticCollection);

  const binasmLanguageSelector = { language: 'binasm', scheme: 'file' };

  function validateDocument(document) {
    const diagnostics = [];
    const text = document.getText();
    const lines = text.split('\n');

    let inAOT = false;
    let inInterpreter = false;
    let hasEnd = false;
    let hasPrograma = false;
    let hasMain = false;
    let sawEnd = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      const lineNum = i + 1;

      if (trimmed.startsWith('programa') || trimmed.startsWith('programa ')) {
        hasPrograma = true;
        inAOT = true;
        if (inInterpreter) {
          diagnostics.push(createDiagnostic(
            document,
            i,
            0,
            trimmed.indexOf('programa'),
            "Mixed dialects: 'programa' (AOT) found in interpreter-style file",
            vscode.DiagnosticSeverity.Error
          ));
        }
      }

      if (trimmed.startsWith('main ') || trimmed === 'main') {
        hasMain = true;
      }

      if (trimmed === 'end;') {
        hasEnd = true;
        sawEnd = true;
        inInterpreter = true;
        if (inAOT && !hasPrograma) {
          diagnostics.push(createDiagnostic(
            document,
            i,
            0,
            4,
            "Mixed dialects: 'end;' (interpreter) found in AOT-style file",
            vscode.DiagnosticSeverity.Error
          ));
        }
      }

      if (inAOT && hasEnd && !hasPrograma) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          0,
          4,
          "Interpreter dialect 'end;' used without AOT 'programa' declaration",
          vscode.DiagnosticSeverity.Warning
        ));
      }

      if (trimmed.includes('omni(') || trimmed.includes('omninum') ||
          trimmed.includes('PI^') || trimmed.includes('OMEGA') ||
          trimmed.includes('EPS') || trimmed.includes('INF') ||
          trimmed.includes('NNUL') || trimmed.includes('NULL') ||
          trimmed.includes('PHI') || trimmed.includes('TAU')) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf(trimmed.match(/omni\(|omninum|PI\^|OMEGA|EPS|INF|NNUL|NULL|PHI|TAU/)[0]),
          trimmed.match(/omni\(|omninum|PI\^|OMEGA|EPS|INF|NNUL|NULL|PHI|TAU/)[0].length,
          "Omninum constants are interpreter-only; not supported in AOT compilation",
          vscode.DiagnosticSeverity.Warning
        ));
      }

      const hexInData = trimmed.match(/^\s*(db|dw|dd|dq)\s+.*0x[0-9a-fA-F]+/);
      if (hexInData) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf('0x'),
          hexInData[0].length,
          "Hex literals not allowed in data directives (db/dw/dd/dq); use decimal",
          vscode.DiagnosticSeverity.Error
        ));
      }

      const cmpImm = trimmed.match(/\bcmp\s+\w+\s*,\s*(-?\d+)/);
      if (cmpImm) {
        const val = parseInt(cmpImm[1], 10);
        if (val < -128 || val > 127) {
          diagnostics.push(createDiagnostic(
            document,
            i,
            trimmed.indexOf(cmpImm[1]),
            cmpImm[1].length,
            `cmp immediate must fit in signed 8-bit (-128..127), got ${val}`,
            vscode.DiagnosticSeverity.Error
          ));
        }
      }

      const shlShr32 = trimmed.match(/\b(shl|shr|sar|sal)\s+(eax|ebx|ecx|edx|esi|edi|ebp|esp|r8d|r9d|r10d|r11d|r12d|r13d|r14d|r15d)\b/);
      if (shlShr32) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf(shlShr32[2]),
          shlShr32[2].length,
          `Shift instructions require 64-bit register, use ${shlShr32[2].replace('e', 'r').replace('d', '')} instead of ${shlShr32[2]}`,
          vscode.DiagnosticSeverity.Error
        ));
      }

      const jzJnz = trimmed.match(/\b(jz|jnz)\b/);
      if (jzJnz) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf(jzJnz[1]),
          jzJnz[1].length,
          `Use 'je' instead of 'jz', 'jne' instead of 'jnz'`,
          vscode.DiagnosticSeverity.Error
        ));
      }

      const movMemImm32 = trimmed.match(/\bmov\s+(dword|qword|word)\s+\[\s*[^\]]+\s*\]\s*,\s*-?\d+/);
      if (movMemImm32) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf(movMemImm32[0]),
          movMemImm32[0].length,
          "Cannot move immediate to memory directly; load into register first",
          vscode.DiagnosticSeverity.Error
        ));
      }

      const callUndefined = trimmed.match(/\bcall\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
      if (callUndefined && !trimmed.includes('.extern') && !trimmed.startsWith(';') && !trimmed.startsWith('//')) {
        const funcName = callUndefined[1];
        const isKnown = text.includes(`${funcName}:`) || 
                       text.includes(`.extern ${funcName}`) ||
                       ['GetModuleHandleW', 'RegisterClassExW', 'CreateWindowExW', 'ShowWindow', 
                        'GetMessageW', 'TranslateMessage', 'DispatchMessageW', 'DefWindowProcW',
                        'PostQuitMessage', 'print', 'read', 'write', 'open', 'close', 'alloc', 
                        'free', 'exit', 'syscall'].includes(funcName);
        if (!isKnown) {
          diagnostics.push(createDiagnostic(
            document,
            i,
            trimmed.indexOf(funcName),
            funcName.length,
            `Call to undefined function '${funcName}'; add '.extern ${funcName}' or define it`,
            vscode.DiagnosticSeverity.Warning
          ));
        }
      }

      const guardRo = trimmed.match(/\.guard\s+ro\s+(\d+)\s+(\d+)/);
      if (guardRo) {
        const region = parseInt(guardRo[1], 10);
        const limit = parseInt(guardRo[2], 10);
        if (region > 0 && limit > 0 && limit > region) {
          diagnostics.push(createDiagnostic(
            document,
            i,
            trimmed.indexOf('.guard'),
            guardRo[0].length,
            `Guard maxwrites (${limit}) exceeds readonly region size (${region})`,
            vscode.DiagnosticSeverity.Warning
          ));
        }
      }

      const exportRawData = trimmed.match(/\.export\s+raw\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
      if (exportRawData) {
        const label = exportRawData[1];
        const isData = text.includes(`.section data`) && text.indexOf(`.section data`) < text.indexOf(exportRawData[0]);
        if (!isData) {
          diagnostics.push(createDiagnostic(
            document,
            i,
            trimmed.indexOf('raw'),
            3,
            "'.export raw' should be used for data labels in .data/.rodata sections",
            vscode.DiagnosticSeverity.Warning
          ));
        }
      }

      const dllMultiple = trimmed.match(/\.dll\s+/g);
      if (dllMultiple && dllMultiple.length > 1) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf('.dll'),
          4,
          "Only one '.dll' directive allowed per artifact; multiple DLLs cause LoadLibrary error 127",
          vscode.DiagnosticSeverity.Error
        ));
      }

      const alignNeg = trimmed.match(/\.align\s+(-?\d+)/);
      if (alignNeg && parseInt(alignNeg[1], 10) < 0) {
        diagnostics.push(createDiagnostic(
          document,
          i,
          trimmed.indexOf(alignNeg[1]),
          alignNeg[1].length,
          "Alignment must be positive",
          vscode.DiagnosticSeverity.Error
        ));
      }
    }

    if (inAOT && !hasEnd && !hasPrograma) {
      diagnostics.push(createDiagnostic(
        document,
        0,
        0,
        1,
        "AOT dialect requires 'programa \"name\"' declaration",
        vscode.DiagnosticSeverity.Error
      ));
    }

    if (inAOT && hasPrograma && !hasMain) {
      diagnostics.push(createDiagnostic(
        document,
        0,
        0,
        1,
        "AOT dialect requires 'main { }' block",
        vscode.DiagnosticSeverity.Error
      ));
    }

    if (inInterpreter && !sawEnd) {
      diagnostics.push(createDiagnostic(
        document,
        lines.length - 1,
        lines[lines.length - 1].length,
        0,
        "Interpreter dialect requires 'end;' at end of file",
        vscode.DiagnosticSeverity.Error
      ));
    }

    diagnosticCollection.set(document.uri, diagnostics);
  }

  function createDiagnostic(document, line, startChar, length, message, severity) {
    const range = new vscode.Range(
      line,
      startChar,
      line,
      startChar + (length > 0 ? length : 1)
    );
    const diagnostic = new vscode.Diagnostic(range, message, severity);
    diagnostic.source = 'BinASM Linter';
    return diagnostic;
  }

  vscode.workspace.onDidChangeTextDocument(event => {
    if (event.document.languageId === 'binasm') {
      validateDocument(event.document);
    }
  }, null, context.subscriptions);

  vscode.workspace.onDidOpenTextDocument(document => {
    if (document.languageId === 'binasm') {
      validateDocument(document);
    }
  }, null, context.subscriptions);

  if (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.languageId === 'binasm') {
    validateDocument(vscode.window.activeTextEditor.document);
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('binasm.validate', () => {
      const editor = vscode.window.activeTextEditor;
      if (editor && editor.document.languageId === 'binasm') {
        validateDocument(editor.document);
        vscode.window.showInformationMessage('BinASM validation complete');
      }
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };