# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-11-24

### Fixed
- Changed extension icon to avoid confusion with SpASM extension
  - New design: Green "B" in rounded square frame
  - Differentiates BinASM from SpASM visually

### Changed
- Updated displayName to "BinASM Assembly Language" for clarity

## [1.0.0] - 2026-11-24

### Added
- Initial release of BinASM VS Code extension
- Syntax highlighting for BinASM language (`.basm` files)
- TextMate grammar covering:
  - AOT dialect (programa + main { })
  - Interpreter dialect (statements + end;)
  - L1 structured assembly
  - Integer, SSE, AVX2 instructions
  - GPR, XMM, YMM registers
  - Directives (.section, .align, .org, .global, .extern, .guard, .equ, .dll, .export)
  - Data definitions (db, dw, dd, dq)
  - Numbers (decimal, hex 0x, binary 0b)
  - Comments (; and //, block ;[ ])
- 15+ code snippets for common patterns
- Real-time linting with diagnostics:
  - Dialect conflict detection
  - Omninum constant warnings (interpreter-only)
  - Hex in data directives error
  - cmp immediate range validation (-128..127)
  - Shift register size validation (64-bit required)
  - jz/jnz → je/jne correction
  - Memory immediate move errors
  - Undefined function call warnings
  - Guard configuration validation
  - DLL directive limits
  - Export raw usage validation
  - Alignment value validation
- Multiple icon sizes (24, 32, 48, 128 px + SVG source)
- MIT license

### Language Features Supported
- BinASM certified subset (integers, memory-register, SSE2 scalar/packed, AVX2 with ymm)
- PE32+ .exe and .dll emission
- ELF64 and relocatable .o
- DLL exports with C-compatible thunks (up to 6 args)
- Runtime memory guard
- Agent protocol (IR → bytes)
- L1 structured frontend

---

## Contributors
- **Martin Alejandro Oviedo** - Original extension author
- **Asistente IA (OpenCode)** - Maintained by El teclas :P