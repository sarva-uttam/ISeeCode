#include "test_main.h"
#include "wasm/runner.h"

#include <string>

TEST(wasm_runner_basic) {
  const std::string source =
      "let x = 0;\n"
      "func inc(){ x = x + 1; return x; }\n"
      "func f(a,b){ return a*10 + b; }\n"
      "print(f(inc(), inc()));\n";

  RunResult result = run_source_to_trace(source);

  REQUIRE(result.ok);
  REQUIRE(result.error_phase.empty());
  REQUIRE(result.trace_jsonl.find("\"type\":\"ProgramStart\"") != std::string::npos);
  REQUIRE(result.trace_jsonl.find("\"type\":\"Print\"") != std::string::npos);
  REQUIRE_EQ(result.stdout_text, std::string("12\n"));
}

TEST(wasm_runner_reports_lex_error) {
  RunResult r = run_source_to_trace("let x = 1 @ 2;\n");
  REQUIRE(!r.ok);
  REQUIRE_EQ(r.error_phase, std::string("lex"));
  REQUIRE_EQ(r.error_line, 1);
  REQUIRE_EQ(r.error_col, 11);
}

TEST(wasm_runner_reports_parse_error) {
  RunResult r = run_source_to_trace("print(1);\nlet x = ;\n");
  REQUIRE(!r.ok);
  REQUIRE_EQ(r.error_phase, std::string("parse"));
  REQUIRE_EQ(r.error_line, 2);
  REQUIRE(r.error_text.find("ParseError") == 0);
  REQUIRE(r.stdout_text.empty());
}

TEST(wasm_runner_reports_runtime_error_with_partial_output) {
  RunResult r = run_source_to_trace("print(1);\nprint(y);\nprint(2);\n");
  REQUIRE(!r.ok);
  REQUIRE_EQ(r.error_phase, std::string("runtime"));
  REQUIRE_EQ(r.error_line, 2);
  REQUIRE(r.error_text.find("UndefinedVariable") == 0);
  REQUIRE_EQ(r.stdout_text, std::string("1\n"));
}

TEST(wasm_runner_input_reads_values) {
  RunResult r = run_source_with_input("let n = 0;\ninput(n);\nprint(n * 2);\n", "21\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("42\n"));
}

TEST(wasm_runner_input_missing_is_error) {
  RunResult r = run_source_to_trace("let n = 0;\ninput(n);\n");
  REQUIRE(!r.ok);
  REQUIRE(r.error_text.find("InputError") == 0);
}

TEST(wasm_runner_input_rejects_non_number) {
  RunResult r = run_source_with_input("let n = 0;\ninput(n);\n", "abc\n");
  REQUIRE(!r.ok);
  REQUIRE(r.error_text.find("InputError") == 0);
}

TEST(wasm_runner_input_requires_declared_variable) {
  RunResult r = run_source_with_input("input(n);\n", "3\n");
  REQUIRE(!r.ok);
  REQUIRE(r.error_text.find("AssignToUndefined") == 0);
}
