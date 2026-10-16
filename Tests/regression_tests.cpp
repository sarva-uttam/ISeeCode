// Regressions for defects recorded in docs/product/CLAUDE-HANDOFF.md.
#include "test_main.h"
#include "wasm/runner.h"

#include <string>

TEST(reg_parameter_assignment_stays_local) {
  RunResult r = run_source_to_trace(
      "let a = 1;\n"
      "func f(a){ a = a + 5; return a; }\n"
      "print(f(10));\n"
      "print(a);\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("15\n1\n"));
}

TEST(reg_local_variable_assignment) {
  RunResult r = run_source_to_trace("func g(){ let t = 1; t = 2; return t; }\nprint(g());\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("2\n"));
}

TEST(reg_function_can_assign_global) {
  RunResult r = run_source_to_trace("let c = 0;\nfunc bump(){ c = c + 1; return 0; }\nbump();\nbump();\nprint(c);\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("2\n"));
}

TEST(reg_logical_and_evaluates_right_operand) {
  RunResult r = run_source_to_trace(
      "print(true && false);\nprint(true && true);\nprint(1 && 0);\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("0\n1\n0\n"));
}

TEST(reg_logical_or_evaluates_right_operand) {
  RunResult r = run_source_to_trace(
      "print(false || true);\nprint(false || false);\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("1\n0\n"));
}

TEST(reg_logical_skipped_operand_has_no_side_effect) {
  RunResult r = run_source_to_trace(
      "func side(){ print(\"SIDE\"); return 1; }\n"
      "print(false && side());\n"
      "print(true || side());\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("0\n1\n"));
}

TEST(reg_string_literal_prints_content) {
  RunResult r = run_source_to_trace("print(\"<b>hi</b>\");\nprint(\"a\", 1, \"b\");\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("<b>hi</b>\na1b\n"));
}

TEST(reg_string_equality_compares_content) {
  RunResult r = run_source_to_trace("print(\"a\" == \"b\");\nprint(\"a\" == \"a\");\n");
  REQUIRE(r.ok);
  REQUIRE_EQ(r.stdout_text, std::string("0\n1\n"));
}

TEST(reg_infinite_loop_is_bounded) {
  RunResult r = run_source_to_trace("while (true) { }\n");
  REQUIRE(!r.ok);
  REQUIRE(r.error_text.find("ExecutionLimitExceeded") == 0);
}

TEST(reg_infinite_recursion_is_bounded) {
  RunResult r = run_source_to_trace("func f(n){ return f(n + 1); }\nprint(f(0));\n");
  REQUIRE(!r.ok);
  REQUIRE(r.error_text.find("CallDepthExceeded") == 0);
}

TEST(reg_output_is_bounded) {
  RunResult r = run_source_to_trace(
      "let i = 0;\nwhile (i < 100000) { print(\"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\"); i = i + 1; }\n");
  REQUIRE(!r.ok);
  REQUIRE(r.error_text.find("OutputLimitExceeded") == 0);
  REQUIRE(r.stdout_text.size() <= 64 * 1024);
}

TEST(reg_runtime_error_location_is_statement) {
  RunResult r = run_source_to_trace("let x = 1;\n\nprint(x / 0);\n");
  REQUIRE(!r.ok);
  REQUIRE_EQ(r.error_line, 3);
  REQUIRE(r.error_text.find("DivideByZero") == 0);
}
