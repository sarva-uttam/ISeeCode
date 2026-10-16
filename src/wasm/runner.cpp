#include "runner.h"

#include <sstream>
#include <vector>

#include "../lexer/lexer.h"
#include "../parser/parser.h"
#include "../ast/ast.h"
#include "../runtime/evaluator.h"
#include "../trace/trace.h"
#include "../trace/json_writer.h"

static std::vector<std::string> split_lines(const std::string& text) {
    std::vector<std::string> lines;
    std::istringstream in(text);
    std::string line;
    while (std::getline(in, line)) lines.push_back(line);
    return lines;
}

static RunResult failure(const std::string& phase, const std::string& message, Loc loc) {
    RunResult result;
    result.ok = false;
    result.error_phase = phase;
    result.error_text = message;
    result.error_line = loc.line;
    result.error_col = loc.col;
    return result;
}

RunResult run_source_with_input(const std::string& source, const std::string& input_text) {
    try {
        Lexer lexer(source);
        std::vector<Token> tokens = lexer.tokenize_all();
        if (lexer.last_error()) {
            return failure("lex", "LexError: " + lexer.last_error()->message, lexer.last_error()->loc);
        }

        Parser parser(tokens);
        Program program = parser.parse_program();
        if (parser.error()) {
            return failure("parse", "ParseError: " + parser.error()->message, parser.error()->loc);
        }

        std::ostringstream trace_stream;
        std::ostringstream stdout_stream;
        TraceEmitter trace_emitter(&trace_stream);

        Evaluator evaluator;
        evaluator.set_trace(&trace_emitter);
        evaluator.set_output_stream(&stdout_stream);
        evaluator.set_input_lines(split_lines(input_text));

        bool ok = evaluator.exec_program(program);

        RunResult result;
        result.trace_jsonl = trace_stream.str();
        result.stdout_text = stdout_stream.str();

        if (!ok) {
            const auto& err = evaluator.last_error();
            result.ok = false;
            result.error_phase = "runtime";
            result.error_text = err ? err->message : "RuntimeError";
            result.error_line = err ? err->loc.line : 0;
            result.error_col = err ? err->loc.col : 0;
            return result;
        }

        result.ok = true;
        return result;
    } catch (const std::exception& e) {
        return failure("runtime", e.what(), Loc{0, 0});
    }
}

RunResult run_source_to_trace(const std::string& source) {
    return run_source_with_input(source, "");
}
