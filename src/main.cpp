#include <fstream>
#include <iostream>
#include <memory>
#include <sstream>
#include <vector>

#include "lexer/lexer.h"
#include "parser/parser.h"
#include "runtime/evaluator.h"
#include "trace/trace.h"
#include "wasm/runner.h"

// Only wait on stdin when the program can actually call input(); otherwise a
// CLI run from an interactive terminal would block for no reason.
static bool program_reads_input(const std::string& source) {
  return source.find("input") != std::string::npos;
}

int main(int argc, char** argv) {
  if (argc < 2) {
    std::cerr << "Usage: vi <program.txt> [--trace <trace.jsonl>]\n";
    return 1;
  }

  std::string program_path = argv[1];

  // Optional: --trace <file>
  std::string trace_path;
  for (int i = 2; i < argc; ++i) {
    std::string a = argv[i];
    if (a == "--trace" && i + 1 < argc) {
      trace_path = argv[i + 1];
      ++i;
    }
  }

  // Read source file
  std::ifstream in(program_path, std::ios::binary);
  if (!in) {
    std::cerr << "Could not open source file: " << program_path << "\n";
    return 1;
  }
  std::ostringstream ss;
  ss << in.rdbuf();
  std::string source = ss.str();

  // Lex
  Lexer lex(source);
  auto tokens = lex.tokenize_all();
  if (lex.last_error()) {
    std::cerr << "LexError "
              << lex.last_error()->loc.line << ":" << lex.last_error()->loc.col
              << " " << lex.last_error()->message << "\n";
    return 1;
  }

  // Parse
  Parser parser(tokens);
  auto program = parser.parse_program();
  if (parser.error()) {
    std::cerr << "ParseError "
              << parser.error()->loc.line << ":" << parser.error()->loc.col
              << " " << parser.error()->message << "\n";
    return 1;
  }

  // Evaluator: print() goes to stdout; input(x) reads lines from stdin.
  Evaluator eval;
  eval.set_output_stream(&std::cout);

  std::vector<std::string> input_lines;
  std::string line;
  if (program_reads_input(source)) {
    while (std::getline(std::cin, line)) input_lines.push_back(line);
  }
  eval.set_input_lines(std::move(input_lines));

  std::unique_ptr<std::ofstream> trace_file;
  std::unique_ptr<TraceEmitter> emitter;
  if (!trace_path.empty()) {
    trace_file = std::make_unique<std::ofstream>(trace_path, std::ios::binary);
    if (!trace_file->is_open()) {
      std::cerr << "Could not open trace file: " << trace_path << "\n";
      return 1;
    }
    emitter = std::make_unique<TraceEmitter>(trace_file.get());
    emitter->reset();
    eval.set_trace(emitter.get());
  }

  if (!eval.exec_program(program)) {
    if (eval.last_error()) {
      std::cerr << "RuntimeError " << eval.last_error()->loc.line << ":"
                << eval.last_error()->loc.col << " " << eval.last_error()->message << "\n";
    } else {
      std::cerr << "RuntimeError\n";
    }
    return 1;
  }

  return 0;
}
