#pragma once
#include <vector>
#include <string>
#include <optional>
#include <unordered_map>
#include <ostream>
#include <iostream>
#include <cstddef>
#include <cstdint>

#include "ast/ast.h"
#include "runtime/env.h"
#include "trace/trace.h"
#include "common/loc.h"

// Resource limits for one program run. They keep a teaching program from
// running forever or exhausting memory; exceeding one is a runtime error.
struct ExecutionLimits {
  int64_t max_steps = 200000;        // statements + loop condition checks
  int max_call_depth = 200;
  std::size_t max_output_bytes = 64 * 1024;
};

class Evaluator {
public:
  Evaluator() = default;

  void set_limits(const ExecutionLimits& limits) {
    limits_ = limits;
  }

  // Values consumed by input(x), one integer per line. When exhausted,
  // input(x) fails with InputError instead of blocking.
  void set_input_lines(std::vector<std::string> lines) {
    input_lines_ = std::move(lines);
    input_pos_ = 0;
  }

  // Execute a whole program.
  // Returns false on runtime error.
  bool exec_program(const Program& program);

  const std::optional<RuntimeError>& last_error() const {
    return err_;
  }

  void set_output_stream(std::ostream* out) {
    out_ = out;
  }

  void set_trace(TraceEmitter* t) {
    trace_ = t;
  }

private:
  Env global_;
  std::optional<RuntimeError> err_;

  // Output destination used by print statements.
  // runner.cpp sets this to stdout_stream so browser output can be captured.
  std::ostream* out_ = nullptr;

  // ---- statement execution ----
  bool exec_stmt(const Stmt* s);

  bool exec_let(const LetStmt* s);
  bool exec_assign(const AssignStmt* s);
  bool exec_exprstmt(const ExprStmt* s);
  bool exec_print(const PrintStmt* s);
  bool exec_input(const InputStmt* s);
  bool exec_return(const ReturnStmt* s);
  bool exec_if(const IfStmt* s);
  bool exec_while(const WhileStmt* s);
  bool exec_func_decl(const FuncDecl* f);

  // ---- expression evaluation ----
  bool eval_expr(const Expr* e, Value& out);
  bool eval_unary(const UnaryExpr* e, Value& out);
  bool eval_binary(const BinaryExpr* e, Value& out);
  bool call_function(const CallExpr* c, Value& out);

  // helpers
  void set_error(RuntimeErrorCode code, const std::string& msg);
  bool count_step();

  ExecutionLimits limits_;
  int64_t steps_ = 0;
  int call_depth_ = 0;
  std::size_t output_bytes_ = 0;
  std::vector<std::string> input_lines_;
  std::size_t input_pos_ = 0;

  Env* frame_ = nullptr; // nullptr means "no function frame"

  // Variable resolution: frame first, then global.
  bool get_var(const std::string& name, Value& out);
  bool assign_var(const std::string& name, const Value& v);
  bool declare_var(const std::string& name, const Value& v);

  std::unordered_map<std::string, const FuncDecl*> functions_;

  bool returning_ = false;
  Value return_value_ = Value::make_int(0);

  TraceEmitter* trace_ = nullptr;
  FrameInfo current_frame_{"<global>", 0};

  void emit_simple(const std::string& type, Loc loc);
  void emit_error_event(
    const std::string& code,
    const std::string& message,
    Loc loc
  );

  Loc current_loc_{1, 1};
};