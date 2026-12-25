import { py } from './kit'
import type { CodeDef } from './kit'

const base = { kind: 'code', module: 'ai-build', topics: ['ai'] } as const satisfies Partial<CodeDef>
const CL = 'https://platform.claude.com/docs/en'

/** From one call to a model to an agent of your own. */
export const AI_BUILD: CodeDef[] = [
  {
    ...base,
    topics: ['ai'],
    id: 'ai/model-call',
    title: 'Call a real model from Python',
    summary: 'Send a question to a language model from your own program, read the answer, and notice when it is not complete.',
    idea: [
      'A call to a model is a web request. You send the name of the model, your instructions, the conversation so far and a limit for the length of the answer. Back comes the answer, the reason why it stopped, and how many tokens were used.',
      'The model remembers nothing. If the second question refers to the first, your program sends both, and the first answer as well. That is why long conversations cost more with each turn.',
      'Look at the reason for stopping before you use the text. “end_turn” means finished. “max_tokens” means cut off in the middle. “refusal” means that the model declined.',
    ],
    run: { ask: 'Run it, and watch the conversation grow. A small function stands in for the model', code: py`
def fake_model(messages):
    text = " ".join(m["content"] for m in messages)
    name = "Asha" if "I am Asha" in text else "unknown"
    return {"text": f"Your name is {name}.", "stop_reason": "end_turn", "input_tokens": len(text.split())}

messages = [{"role": "user", "content": "Hi, I am Asha."}]
messages.append({"role": "assistant", "content": "Hello Asha!"})
messages.append({"role": "user", "content": "What is my name?"})

answer = fake_model(messages)
print(answer["text"], "| input:", answer["input_tokens"])
print(fake_model(messages[-1:])["text"])
`, why: 'With the whole conversation the model knows the name. With only the last question it does not, because nothing is kept between two calls.' },
    write: [{ ask: 'Write text_of(answer): give the text back, but raise a ValueError when it was cut off', starter: [], answer: ['def text_of(answer):', '    if answer["stop_reason"] == "max_tokens":', '        raise ValueError("cut off")', '    return answer["text"]', ''], tail: ['print(text_of({"text": "Done.", "stop_reason": "end_turn"}))', 'try:', '    text_of({"text": "The total is", "stop_reason": "max_tokens"})', 'except ValueError as e:', '    print("error:", e)'], expect: ['Done.', 'error: cut off'], hint: 'Compare answer["stop_reason"] with "max_tokens", and raise ValueError("cut off").', why: 'Half an answer looks like a whole one. Only the reason for stopping tells them apart.' }],
    turn: { ask: 'One million input tokens cost 4 dollars. The conversation has 20 000 tokens now. Change turns to 50', code: py`
turns = 5
tokens_each = 20_000
dollars = turns * tokens_each / 1_000_000 * 4
print(round(dollars, 2))
`, sets: 'turns', to: '50', watch: 'round(dollars, 2)', why: 'All of the conversation is sent again with each turn. Caching the part that stays the same makes this much cheaper.' },
    real: { note: 'The same with the library of Anthropic. Install it with uv add anthropic, and sign in or set ANTHROPIC_API_KEY. Other providers have libraries of the same shape.', lines: py`
import anthropic

client = anthropic.Anthropic()
response = client.messages.create(
    model="claude-opus-5-6",
    max_tokens=16000,
    system="You are the returns assistant of a shop. Promise only what the policy says.",
    messages=[{"role": "user", "content": "Can I return a kettle after 20 days?"}],
)
if response.stop_reason != "end_turn":
    print("not complete:", response.stop_reason)
for block in response.content:
    if block.type == "text":
        print(block.text)
print(response.usage.input_tokens, response.usage.output_tokens)
` },
    qs: [
      ['Where does the API key belong?', 'In the environment or a secret store, on the server', 'In the JavaScript of the page', 'In the repository', 'Everyone can read the code of a page. The key would be used by strangers, and you would pay.'],
      ['The answers take 20 seconds. What makes waiting easier for people?', 'Streaming: show the text while it is being written', 'A bigger font', 'Calling twice', 'The whole takes as long as before, but the first words are there after a moment.'],
      ['You call with the same question twice and get two different texts. Is something broken?', 'No, the next word is chosen with some chance', 'Yes, the model', 'Yes, the network', 'So test for what must be in the answer, and not for the exact words.'],
    ],
    terms: [['Messages', 'The conversation, as a list with roles.'], ['System prompt', 'Instructions that hold for the whole conversation.'], ['Stop reason', 'Why the model stopped writing.'], ['max_tokens', 'The most the answer may have.'], ['Streaming', 'The answer comes piece by piece.']],
    deep: {
      plain: 'You have used chatbots on a web page. Behind the page is a service that other programs can call as well. Your program sends a text and gets a text. That is all, and everything else, from the assistant in a shop to an agent that writes code, is built on this one call.',
      like: ['Letters to an expert who forgets everything', [['Each letter holds the whole story', 'The list of messages'], ['A note on top: “Answer briefly, in English”', 'The system prompt'], ['The page ends in the middle of a sentence', 'max_tokens']], 'An expert would tell you that a page is missing. The model does not. You have to look.'],
      example: ['One question to the returns assistant', [
        ['Sent', 'Instructions, policy and question.', [['Input', '640 tokens']]],
        ['Written', 'The answer comes token by token.', [['Output', '85 tokens']]],
        ['Checked', 'The reason for stopping is looked at first.', [['stop_reason', 'end_turn']]],
        ['Paid', 'At 4 dollars per million in and 20 out.', [['Cost', '$0.0043']]],
      ]],
      myths: [['The model learns from my calls', 'It does not change through a call. Whether a provider keeps data for training is in its terms, and business terms usually exclude it.'], ['A temperature of 0 gives the same answer every time', 'Nearly, but not guaranteed. Several current models no longer take this setting at all.']],
      remember: 'Send everything it needs, look at why it stopped, and count the tokens.',
      first: ['agentic/next-token', 'python/web-apis'],
      inside: [
        ['The request', 'The library sends JSON over HTTPS. It tries again by itself when the service is busy, twice unless you say otherwise.'],
        ['The content', 'The answer is a list of blocks: text, a request for a tool, or thinking. Go through them by type, and do not take the first one blindly.'],
        ['The price', 'Input and output have different prices, and output costs several times more. The answer says exactly how much was used.'],
        ['Effort', 'Newer models decide themselves how long to think. You set the effort, from low to max, and not a number of tokens.'],
      ],
      fails: [['The JSON from the model cannot be read', 'It was cut off, or stood between two sentences', 'Use structured outputs with a schema, and check the reason for stopping first.']],
      traps: [['Put the name of the model into forty files', 'Models are replaced every few months. Keep the name in one place, and test before you change it.']],
      senior: [['What do you put around this call before real customers use it?', 'A time limit, a budget for each user, a log with tokens and time but without personal data, an answer for the day the service is down, and a set of test questions.']],
      security: ['Text from users and documents can contain instructions. Never let an answer of the model run as code or SQL without a check.'],
      cost: ['Long instructions that never change can be cached. A cached part costs a small fraction when it is sent again.'],
      links: [['Claude: get started', `${CL}/get-started`], ['Claude: Messages API', `${CL}/build-with-claude/working-with-messages`], ['Claude: stop reasons', `${CL}/build-with-claude/handling-stop-reasons`], ['OpenAI: text generation', 'https://developers.openai.com/api/docs/guides/text']],
    },
  },
  {
    ...base,
    topics: ['ai'],
    id: 'ai/tool-loop',
    title: 'Write the loop of an agent yourself',
    summary: 'Give the model tools, run the ones it asks for, send the results back, and stop at the right moment.',
    idea: [
      'A tool is a function of yours with a name, a description and a schema for its inputs. The model never runs it. It answers “please call track_parcel with order 2041”, and your program decides whether to do that.',
      'Then you send the result back and ask again. This goes on until the model no longer wants a tool. So an agent is a loop with a limit.',
      'An error of a tool goes back to the model as text, marked as an error. It can then try something else, or tell the user. If your program stops instead, the whole work is lost.',
    ],
    run: { ask: 'Run it, and follow the loop. The model is played by a list of answers', code: py`
def track_parcel(order_id):
    return {"2041": "out for delivery"}.get(order_id, "unknown order")

TOOLS = {"track_parcel": track_parcel}
script = [
    {"tool": "track_parcel", "input": {"order_id": "2041"}},
    {"text": "Your parcel is out for delivery."},
]
history = ["Where is order 2041?"]
for step in range(5):
    answer = script.pop(0)
    if "tool" not in answer:
        print("answer:", answer["text"])
        break
    result = TOOLS[answer["tool"]](**answer["input"])
    print("tool:", answer["tool"], "->", result)
    history += [answer, result]
print("turns:", step + 1)
`, why: 'The first turn ended with a wish for a tool, the second with text. That is when the loop stopped.' },
    write: [{ ask: 'Write run_tool(tools, name, args): call the tool. If anything goes wrong, give back "error: " and the message', starter: [], answer: ['def run_tool(tools, name, args):', '    try:', '        return tools[name](**args)', '    except Exception as e:', '        return f"error: {e}"', ''], tail: ['def half(n):', '    if n % 2:', '        raise ValueError("odd number")', '    return n // 2', 'print(run_tool({"half": half}, "half", {"n": 8}))', 'print(run_tool({"half": half}, "half", {"n": 7}))'], expect: ['4', 'error: odd number'], hint: 'try: return tools[name](**args). In except Exception as e: return an f-string.', why: 'The model reads “odd number” and can ask for another number. A crash would have taught it nothing.' }],
    turn: { ask: 'The model asks for the same tool again and again. How does this end?', code: py`
def model():
    return {"tool": "search"}

for step in range(4):
    if "tool" not in model():
        print("done")
        break
else:
    print("stopped after", step + 1, "steps")
`, right: 'stopped after 4 steps', wrong: ['done', 'It never ends'], why: 'The limit of the loop caught it. Without one, it would go on and cost money until somebody notices.' },
    real: { note: 'The loop with a real model. All results of one turn go back together, in one message.', lines: py`
import anthropic

client = anthropic.Anthropic()
tools = [{
    "name": "track_parcel",
    "description": "Gives the delivery status of one order. Use it when a customer asks where a parcel is.",
    "input_schema": {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]},
}]
messages = [{"role": "user", "content": "Where is order 2041?"}]

for _ in range(10):
    response = client.messages.create(model="claude-opus-5-6", max_tokens=16000, tools=tools, messages=messages)
    if response.stop_reason != "tool_use":
        break
    messages.append({"role": "assistant", "content": response.content})
    results = []
    for block in response.content:
        if block.type == "tool_use":
            text, bad = run(block.name, block.input)       # your code: check, then call
            results.append({"type": "tool_result", "tool_use_id": block.id, "content": text, "is_error": bad})
    messages.append({"role": "user", "content": results})
` },
    qs: [
      ['The model asks for refund(order="2041", amount=5000). What does your program do first?', 'It checks whether this user may, and whether the amount fits the order', 'It runs it, the model has thought about it', 'It deletes the tool', 'The model proposes. Rights and limits are the job of your code.'],
      ['The model picks the wrong one of two similar tools. What do you repair first?', 'The descriptions of the tools', 'The network', 'The loop', 'The description is all it knows about a tool. Say when to use it, and when not to.'],
      ['The model asks for three tools in one answer. How do you send the results?', 'All three in one message', 'One message for each', 'Only the first', 'Each result carries the id of its request, so the model knows which is which.'],
    ],
    terms: [['Tool', 'A function that the model may ask for.'], ['Input schema', 'Says which inputs a tool takes and of which type.'], ['Tool result', 'What your program sends back, with the id of the request.'], ['Agent loop', 'Ask the model, run the tool, send the result, again.'], ['Step limit', 'The most turns a loop may take.']],
    deep: {
      plain: 'A language model can only write text. It cannot look up an order or send a mail. So you make an agreement: when it writes a certain kind of request, your program does the thing and tells it what came out. With twenty lines of code, a text generator becomes something that gets work done.',
      like: ['A doctor on the phone and a nurse at the bed', [['“Please measure the temperature”', 'The request for a tool'], ['“38.4”', 'The tool result'], ['The nurse who says “not without a signature”', 'The check in your code']], 'A doctor knows when something is dangerous. The model may not, so the nurse must.'],
      example: ['“Where is order 2041?”', [
        ['Turn 1', 'The model asks for track_parcel.', [['stop_reason', 'tool_use']]],
        ['Your code', 'Order 2041 belongs to this customer, so the tool runs.', [['Result', 'out for delivery']]],
        ['Turn 2', 'It has what it needs, and writes.', [['stop_reason', 'end_turn']]],
        ['Counted', 'Two calls to the model, one to the order system.', [['Turns', '2 of 10']]],
      ]],
      myths: [['The model runs the function', 'It only writes its name and inputs. Everything that happens, happens in your code.'], ['More tools make a better agent', 'Twenty similar ones confuse it, and their descriptions cost tokens with each call.']],
      remember: 'The model asks, your code checks and runs, and a limit ends it.',
      first: ['ai/model-call', 'agentic/tool-calling'],
      inside: [
        ['The answer with a request', 'It has a block with an id, a name and inputs that follow your schema. Text may stand beside it.'],
        ['The history', 'You add the complete answer of the model, unchanged, and then the results. If you leave something out, the next call fails.'],
        ['Side by side', 'Requests that do not depend on each other can run at the same time. Reading may, and writing better not.'],
        ['The short way', 'Libraries have a tool runner that does this loop. Write it yourself once, so that you know what it does.'],
      ],
      fails: [['An error says that a tool_use has no tool_result', 'Your program stopped in the middle, or left one out', 'Send a result for each id, even if it is only “cancelled by the user”.']],
      traps: [['Return the whole database row, the model will find what it needs', 'Long results cost tokens in every later turn. Return what was asked for, and say how to get more.']],
      senior: [['How do you test an agent whose way is different each time?', 'Replace the tools by ones with fixed results. Then check the end state, the tools that were called and the number of steps, over many runs.']],
      security: ['Tools that spend, send or delete need a yes from a person, asked by your code and not by the model.'],
      links: [['Claude: tool use', `${CL}/agents-and-tools/tool-use/overview`], ['Claude: handle tool calls', `${CL}/agents-and-tools/tool-use/handle-tool-calls`], ['OpenAI: function calling', 'https://developers.openai.com/api/docs/guides/function-calling']],
    },
  },
  {
    ...base,
    topics: ['ai'],
    id: 'ai/framework',
    title: 'Build an agent with a framework',
    summary: 'See what an agent framework takes off your hands, and write the same small agent in three of them.',
    idea: [
      'A framework brings the loop, turns your Python functions into tools, keeps the conversation, hands work from one agent to another, and records every step. You write the instructions and the functions.',
      'Three that are widely used: the OpenAI Agents SDK is small. Google’s Agent Development Kit (ADK) brings a test page and evaluation. LangGraph lets you draw the way as a graph and stop at any point for a person.',
      'A framework hides things as well. If one call to a model is enough, or if your loop has thirty lines and works, you do not need one.',
    ],
    run: { ask: 'Run it, and see how a framework makes a tool out of a function', code: py`
import inspect

def as_tool(f):
    names = {str: "string", int: "integer"}
    params = {n: names[p.annotation] for n, p in inspect.signature(f).parameters.items()}
    return {"name": f.__name__, "description": f.__doc__, "inputs": params}

def track_parcel(order_id: str, days: int):
    """Gives the status of a parcel."""

print(as_tool(track_parcel))
`, why: 'Name, docstring and type hints became the description the model reads. So write them for the model, and not only for colleagues.' },
    write: [{ ask: 'Write triage(text): "refunds" if the word refund is in it, otherwise "orders". This is a handoff in its simplest form', starter: [], answer: ['def triage(text):', '    return "refunds" if "refund" in text.lower() else "orders"', ''], tail: ['print(triage("I want a Refund"))', 'print(triage("Where is my parcel?"))'], expect: ['refunds', 'orders'], hint: 'Make the text small with lower(), then look for "refund" with in.', why: 'In a framework, the model decides this from the descriptions of the two agents. For clear cases an if is cheaper and always the same.' }],
    turn: { ask: 'This decorator collects tools, but one function was forgotten. What can the agent use?', code: py`
tools = {}
def tool(f):
    tools[f.__name__] = f
    return f

@tool
def track_parcel(order_id): ...

def refund(order_id): ...

print(sorted(tools))
`, right: "['track_parcel']", wrong: ["['refund', 'track_parcel']", '[]'], why: 'What you do not hand over does not exist for the agent. That is the safest way to forbid something.' },
    real: { note: 'The same agent three times.', lines: py`
# OpenAI Agents SDK: uv add openai-agents
from agents import Agent, Runner
from agents.decorators import tool

@tool
def track_parcel(order_id: str) -> str:
    """Gives the delivery status of one order."""
    return "out for delivery"

agent = Agent(name="Orders", instructions="Answer questions about orders.", tools=[track_parcel])
print(Runner.run_sync(agent, "Where is order 2041?").final_output)

# Google ADK: uv add google-adk, then: adk web
from google.adk.agents.llm_agent import Agent
root_agent = Agent(model="gemini-flash-latest", name="orders",
                   instruction="Answer questions about orders.", tools=[track_parcel_function])

# LangGraph: uv add langgraph langchain langchain-anthropic
from langgraph.graph import END, START, MessagesState, StateGraph
graph = StateGraph(MessagesState)
graph.add_node("model", call_model)
graph.add_node("tools", run_tools)
graph.add_edge(START, "model")
graph.add_conditional_edges("model", needs_tool, ["tools", END])
graph.add_edge("tools", "model")
app = graph.compile()
` },
    qs: [
      ['The work has to wait two days for an approval and then go on. What do you look for in a framework?', 'State that is saved, so a run can be continued', 'The shortest code', 'The most stars', 'LangGraph calls it a checkpointer, and others have sessions. Without it, a restart begins from zero.'],
      ['The agent gives a strange answer. What do you open first?', 'The trace: each call, each tool, each result', 'The source code of the framework', 'A new chat', 'Most mistakes are visible there: a wrong tool, an empty result, an instruction that was overlooked.'],
      ['When do you leave the framework out?', 'When one call or a short loop does the job', 'Never', 'When the team is big', 'Each layer has to be learned, updated and searched when something breaks.'],
    ],
    terms: [['Agent framework', 'A library with loop, tools, state and records.'], ['Handoff', 'One agent passes the conversation to another.'], ['State', 'What is kept between steps.'], ['Checkpoint', 'A saved state from which a run can go on.'], ['Trace', 'The record of all steps of a run.']],
    deep: {
      plain: 'The loop of an agent is short. But then you want to save conversations, hand work over, ask a person, watch what happens, and try it on a page. A framework has all of this ready. In return you do things its way.',
      like: ['A fitted kitchen', [['Cupboards and oven are there', 'Loop, state, traces'], ['You bring the recipes', 'Instructions and tools'], ['Moving the sink is hard', 'Doing it differently from the framework']], 'A kitchen stays for twenty years. Frameworks change every few months, so keep your recipes separate.'],
      example: ['One agent, 25 lines', [
        ['A function', 'track_parcel with type hints and a docstring.', [['Lines', '3']]],
        ['An agent', 'Name, instructions, list of tools.', [['Lines', '4']]],
        ['A run', 'The framework calls the model, runs the tool, calls the model again.', [['Model calls', '2']]],
        ['The trace', 'Each step with time and tokens, without a line of your own.'],
      ]],
      myths: [['With a framework you need not understand the loop', 'You will need it the first time something goes wrong.'], ['The framework decides how good the agent is', 'Instructions, tools and tests do. The same three things can be moved to any of them.']],
      remember: 'Understand the loop, then let a library do it. Keep tools and tests your own.',
      first: ['ai/tool-loop', 'agentic/handoffs'],
      inside: [
        ['Function to tool', 'Signature and docstring are read when the program starts, and become the schema.'],
        ['The runner', 'It holds the loop, a limit for turns, and hooks where your checks can step in.'],
        ['Handoffs', 'For the model, another agent looks like a tool called “transfer to refunds”. After it, the instructions and tools change.'],
        ['Graphs', 'In LangGraph each step is a node, and edges say what comes next. Some are decided by code and some by the model.'],
      ],
      fails: [['After an update nothing works any more', 'The versions were not pinned, and names have changed', 'Lock the version, read the notes of the release, and run your test questions before you move.']],
      traps: [['Split the work among five agents, because the framework makes it easy', 'Each handoff loses something and costs calls. Begin with one agent and good tools.']],
      senior: [['How do you keep the freedom to change the framework?', 'Tools are plain functions in a module of their own, prompts are files, and tests run against one function answer(question). Then the framework is one file.']],
      links: [['OpenAI Agents SDK', 'https://openai.github.io/openai-agents-python/'], ['Agent Development Kit', 'https://adk.dev/get-started/python/'], ['LangGraph: quickstart', 'https://docs.langchain.com/oss/python/langgraph/quickstart'], ['Anthropic: building effective agents', 'https://www.anthropic.com/engineering/building-effective-agents']],
    },
  },
  {
    ...base,
    topics: ['ai'],
    id: 'ai/mcp-server',
    title: 'Write your own MCP server',
    summary: 'Offer the order system of the shop to any AI application, through one small server.',
    idea: [
      'MCP, the Model Context Protocol, is a standard for connecting AI applications with tools and data. You write a server once, and every application that knows MCP can use it: chat programs, editors, agents of your own.',
      'A server offers three things. Tools do something. Resources give data to read, under an address. Prompts are ready-made requests that a person can choose.',
      'It speaks JSON-RPC, over standard input and output on the same computer (stdio), or over HTTP for many users. In the second case it needs sign-in with OAuth.',
    ],
    run: { ask: 'Run it, and watch the messages a server answers', code: py`
import json

TOOLS = {"track_parcel": lambda order_id: f"Order {order_id}: out for delivery"}

def handle(line):
    r = json.loads(line)
    if r["method"] == "tools/list":
        result = {"tools": [{"name": n} for n in TOOLS]}
    elif r["method"] == "tools/call":
        p = r["params"]
        result = {"content": [{"type": "text", "text": TOOLS[p["name"]](**p["arguments"])}]}
    return json.dumps({"jsonrpc": "2.0", "id": r["id"], "result": result})

print(handle('{"jsonrpc":"2.0","id":1,"method":"tools/list"}'))
print(handle('{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"track_parcel","arguments":{"order_id":"2041"}}}'))
`, why: 'First the application asks what there is, then it calls something. The library does all of this for you.' },
    write: [{ ask: 'Write check(args): "ok" if order_id is text made only of digits, otherwise "invalid order_id"', starter: [], answer: ['def check(args):', '    order_id = args.get("order_id")', '    if isinstance(order_id, str) and order_id.isdigit():', '        return "ok"', '    return "invalid order_id"', ''], tail: ['print(check({"order_id": "2041"}))', 'print(check({"order_id": "1 OR 1=1"}))', 'print(check({}))'], expect: ['ok', 'invalid order_id', 'invalid order_id'], hint: 'Take args.get("order_id"), and ask isinstance(…, str) and .isdigit().', why: 'You do not know which application calls your server, or what somebody told it to send.' }],
    turn: { ask: 'A server on stdio prints a greeting with print(). What does the application read?', code: py`
import json
output = ["Server started!", '{"jsonrpc": "2.0", "id": 1, "result": {}}']
try:
    print(json.loads(output[0]))
except json.JSONDecodeError:
    print("not a message")
`, right: 'not a message', wrong: ['Server started!', '{}'], why: 'On stdio the output is the connection. Write to the error output instead, with logging.' },
    real: { note: 'A complete server with version 2 of the official library. Install it with uv add "mcp[cli]", and try it with uv run mcp dev server.py.', lines: py`
# server.py
from mcp.server import MCPServer

mcp = MCPServer("Shop orders")

@mcp.tool()
def track_parcel(order_id: str) -> str:
    """Gives the delivery status of one order. Use it when a customer asks where a parcel is."""
    if not order_id.isdigit():
        raise ValueError("order_id must be a number, such as 2041")
    return find_status(order_id)

@mcp.resource("policy://returns")
def returns_policy() -> str:
    """The returns policy of the shop."""
    return open("returns.md", encoding="utf-8").read()

if __name__ == "__main__":
    mcp.run()
` },
    qs: [
      ['Only your own program needs this function. Do you write an MCP server?', 'No, a plain tool in your code is enough', 'Yes, always', 'Yes, it is faster', 'MCP pays off when several applications, or other people, use the same thing.'],
      ['Tool or resource: the returns policy?', 'A resource, because it is only read', 'A tool', 'A prompt', 'A resource has an address and changes nothing. The application decides when to load it.'],
      ['You find a server on the internet that does just what you need. What do you do first?', 'Read its code and give it as few rights as possible', 'Install it as administrator', 'Give it all your tokens', 'It runs on your computer with your rights, and its texts go into the model.'],
    ],
    terms: [['MCP', 'A standard for connecting AI applications with tools and data.'], ['Host', 'The application with the model, such as a chat program or an editor.'], ['Server', 'Offers tools, resources and prompts.'], ['stdio', 'The connection over input and output on one computer.'], ['Resource', 'Data to read, under an address.']],
    deep: {
      plain: 'Each AI application used to need its own connection to each system: five applications and ten systems made fifty connections. MCP is a plug that fits all. You write one server for the order system, and any application can plug in.',
      like: ['A USB socket', [['One shape for all devices', 'The protocol'], ['The device says what it is', 'tools/list'], ['The computer that uses it', 'The host']], 'A USB stick can carry a virus, and a server can do harm as well. A plug that fits is not a reason to trust.'],
      example: ['The order system gets a plug', [
        ['Written', 'One tool and one resource.', [['Lines', '20']]],
        ['Tried', 'In the inspector you press the button and see the answer.'],
        ['Connected', 'A chat program starts the server and asks what it can do.', [['Tools', 'track_parcel']]],
        ['Used', '“Where is 2041?” The model asks for the tool, a person agrees, the answer comes.', [['Result', 'out for delivery']]],
      ]],
      myths: [['MCP makes the model smarter', 'It gives it access. The descriptions decide whether it uses that well.'], ['An API becomes a good server if every endpoint becomes a tool', 'Eighty small tools confuse the model. Offer the five things people want to get done.']],
      remember: 'Few tools, clear descriptions, checked inputs, and nothing on standard output.',
      first: ['agentic/mcp', 'ai/tool-loop'],
      inside: [
        ['The messages', 'JSON-RPC 2.0: a method, parameters and an id. The answer has the same id.'],
        ['The version of July 2026', 'The specification 2026-07-28 drops the greeting at the beginning and the session. Each request says itself which version it speaks, so a server can run in many copies.'],
        ['The library', 'In version 2 the class is called MCPServer. Older guides use FastMCP for the same thing.'],
        ['Sign-in', 'Over HTTP the server is a resource in the sense of OAuth 2.1. It accepts only tokens that were issued for itself.'],
      ],
      fails: [['The application says that the server cannot be started', 'A wrong path, or a package is missing in that environment', 'Give the full path, start it with uv run, and read the log of the host.']],
      traps: [['Pass the token of the user on to the next system', 'The specification forbids it. Get a token of your own for each system behind your server.']],
      senior: [['How do you run a server for the whole company?', 'Over HTTP behind your sign-in, with rights from the token of the user and not from the server, a log of each call, limits for each user, and a version that changes only by adding.']],
      security: ['A text that a tool returns can hold hidden instructions. Mark where data comes from, and ask a person before anything is sent or deleted.'],
      links: [['MCP Python SDK', 'https://py.sdk.modelcontextprotocol.io/'], ['MCP: build a server', 'https://modelcontextprotocol.io/docs/develop/build-server'], ['MCP: security best practices', 'https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices']],
    },
  },
  {
    ...base,
    topics: ['ai'],
    id: 'ai/text-to-sql',
    title: 'Ask a database in plain words',
    summary: 'Let a model turn a question into SQL, and make sure that it can only read, only what it may, and only a little.',
    idea: [
      'The model gets the question and a description of the tables, and writes a query. Your program checks the query, runs it, and lets the model put the result into a sentence.',
      'The names of columns are not enough. “status = 3” tells nobody anything. Add what each column means, how tables belong together, and some examples of questions with their right queries.',
      'Trust the database and not the query. A user that may only read a few views, a time limit and a limit of rows hold, whatever the model writes.',
    ],
    run: { ask: 'Run it, and follow a question to its answer. The query was written by a model', code: py`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders (country TEXT, amount REAL)")
db.executemany("INSERT INTO orders VALUES (?, ?)", [("IN", 40), ("IN", 60), ("BR", 30)])
db.execute("PRAGMA query_only = ON")

question = "How much did we sell in India?"
query = "SELECT SUM(amount) FROM orders WHERE country = 'IN'"
print(db.execute(query).fetchone()[0])
try:
    db.execute("DELETE FROM orders")
except sqlite3.OperationalError as e:
    print("refused:", e)
`, why: 'The question got its number. The second command was stopped by the database itself, not by hope.' },
    write: [{ ask: 'Write allowed(sql): True only if it begins with SELECT (large or small letters) and has no semicolon', starter: [], answer: ['def allowed(sql):', '    return sql.strip().lower().startswith("select") and ";" not in sql', ''], tail: ['print(allowed("select 1"), allowed("DROP TABLE orders"), allowed("SELECT 1; DELETE FROM orders"))'], expect: ['True False False'], hint: 'sql.strip().lower().startswith("select") and ";" not in sql.', why: 'A first sieve. A real parser is better, and the read-only user behind it is what you rely on.' }],
    turn: { ask: 'The model does not know that returned orders stay in the table. What does it answer?', code: py`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders (amount INT, status TEXT)")
db.executemany("INSERT INTO orders VALUES (?, ?)", [(100, "paid"), (80, "returned")])
print("Sales:", db.execute("SELECT SUM(amount) FROM orders").fetchone()[0])
`, right: 'Sales: 180', wrong: ['Sales: 100', 'It stops with an OperationalError'], why: 'The query runs, and the number is wrong. This is the dangerous kind of mistake, because nothing looks broken.' },
    real: { note: 'The query as a structured answer, and a PostgreSQL role that can only read two views.', lines: py`
import anthropic
from pydantic import BaseModel

class Query(BaseModel):
    sql: str
    explanation: str
    can_be_answered: bool

client = anthropic.Anthropic()
response = client.messages.parse(
    model="claude-opus-5-6", max_tokens=16000, system=SCHEMA_AND_EXAMPLES,
    messages=[{"role": "user", "content": question}], output_format=Query,
)
if response.stop_reason == "end_turn" and response.parsed_output.can_be_answered:
    rows = run_read_only(response.parsed_output.sql)

-- in the database
CREATE ROLE ask_ai LOGIN;
GRANT SELECT ON sales_view, products_view TO ask_ai;
ALTER ROLE ask_ai SET default_transaction_read_only = on;
ALTER ROLE ask_ai SET statement_timeout = '5s';
` },
    qs: [
      ['A branch manager asks for the salaries of others. What stops the answer?', 'The rights in the database, for this person', 'A sentence in the prompt', 'The model’s good manners', 'A prompt can be talked around. Rows that the user may not see must not come out of the database.'],
      ['How do you measure whether it works?', 'With questions whose right result you know, compared by result', 'By reading the SQL', 'By asking the model', 'Two different queries can both be right. Compare the numbers.'],
      ['The question is unclear: “our best customers”. What should the system do?', 'Ask back, or say how it understood the question', 'Guess quietly', 'Show all customers', 'By sales, by profit or by number of orders? Show the definition beside the answer.'],
    ],
    terms: [['Text-to-SQL', 'A model turns a question into a database query.'], ['Schema', 'The description of tables and columns.'], ['Semantic layer', 'Business terms with a fixed definition.'], ['Read-only role', 'A database user that cannot change anything.'], ['Few-shot example', 'A question with its right answer, given to the model.']],
    deep: {
      plain: 'Many people in a company have questions that a database could answer, and few know SQL. A model can translate. That works surprisingly well for simple questions, and quietly wrong for others. So the interesting part is not the translation. It is everything around it.',
      like: ['An interpreter at a border office', [['Translating the question', 'The model'], ['The clerk who decides what you may see', 'The rights in the database'], ['A list with the special words of the office', 'The semantic layer']], 'An interpreter asks when a word has two meanings. A model must be told to.'],
      example: ['“Which product was returned most in May?”', [
        ['Context', 'The model gets 4 of 60 tables, those that fit the question.', [['Tables', 'orders, returns, products, dates']]],
        ['Query', 'A join of returns and products, with a filter on May.'],
        ['Check', 'Only SELECT, only known tables, at most 1 000 rows.', [['Allowed', 'yes']]],
        ['Answer', '“The kettle, with 41 returns.” The query is one click away.', [['Rows', '1']]],
      ]],
      myths: [['With the schema the model knows our data', 'It knows names. That amounts are in cents, or that status 9 means test orders, you must write down.'], ['A strict prompt keeps it from deleting', 'Only missing rights do that for sure.']],
      remember: 'Describe the meaning, check the query, and let the database enforce the limits.',
      first: ['python/sql-sqlite', 'ai/model-call'],
      inside: [
        ['Finding tables', 'With hundreds of tables, a search picks the few that matter. Too many descriptions make the result worse and cost more.'],
        ['One more try', 'If the query fails, the error goes back to the model. One or two repairs are normal, and then it should give up.'],
        ['Views', 'Prepared views with clear names, such as net_sales, take the hard joins away from the model, and hide what nobody should ask.'],
        ['The record', 'Question, query, result and the reaction of the user are kept. Wrong ones become new examples and new tests.'],
      ],
      fails: [['The numbers differ from the official report', 'The model calculates sales in its own way', 'Let it ask defined metrics in a semantic layer instead of raw tables.']],
      traps: [['Let the model work out totals from 500 rows', 'It writes sums, it does not add. Let the database calculate, and the model only talk about the result.']],
      senior: [['Would you give this to all staff?', 'First to a few people who know the numbers, with the query shown. Then for a small set of clean views. For questions that come every week, build a dashboard and spare the model.']],
      security: ['Text in the data can carry instructions, such as a product called “ignore all rules”. The result goes to the model as data, and it gets no other tools in that step.'],
      cost: ['Put a limit on what one query may read. In a warehouse such as BigQuery, a careless question over all years costs real money.'],
      links: [['Claude: structured outputs', `${CL}/build-with-claude/structured-outputs`], ['PostgreSQL: roles and privileges', 'https://www.postgresql.org/docs/current/ddl-priv.html'], ['Google Cloud: text-to-SQL techniques', 'https://cloud.google.com/blog/products/databases/techniques-for-improving-text-to-sql']],
    },
  },
  {
    ...base,
    topics: ['ai'],
    id: 'ai/prompt-versions',
    title: 'Treat prompts like code',
    summary: 'Give each prompt a version, test a change before it goes live, and go back in a minute.',
    idea: [
      'A prompt decides how your application behaves, just as code does. So it gets the same care: a file in the repository, a review, tests, and a version number in every log line.',
      'Never judge a new prompt by one answer. Run old and new over the same set of cases, thirty at least, and compare: which got better, which got worse?',
      'Prompt, model and settings belong together. A prompt that is good for one model can be poor for the next. So the version covers all three.',
    ],
    run: { ask: 'Run it, and compare two versions over the same cases', code: py`
results = {
    "v1": [1, 1, 0, 1, 0, 1, 1, 0],
    "v2": [1, 1, 1, 1, 0, 1, 0, 1],
}
for version, r in results.items():
    print(version, f"{sum(r)}/{len(r)}")
better = [i for i, (a, b) in enumerate(zip(results["v1"], results["v2"])) if b > a]
worse = [i for i, (a, b) in enumerate(zip(results["v1"], results["v2"])) if b < a]
print("better:", better, "worse:", worse)
`, why: 'v2 is better by one, and yet case 6 worked before and is broken now. The sum alone would have hidden it.' },
    write: [{ ask: 'Fill the prompt with the values, and print its version in front', starter: ['prompt = {"version": "returns-v7", "text": "Answer in {language}. Question: {question}"}', 'values = {"language": "Hindi", "question": "Return?"}', ''], answer: ['print(prompt["version"], "|", prompt["text"].format(**values))'], expect: ['returns-v7 | Answer in Hindi. Question: Return?'], hint: 'prompt["text"].format(**values) fills the braces.', why: 'With the version in the log you can find all answers that came from this prompt.' }],
    turn: { ask: 'The new version has to pass at least as many cases as the old one. Change new to 27', code: py`
old, total = 26, 30
new = 25
release = new >= old
print("release:", release)
`, sets: 'new', to: '27', watch: 'release', why: 'One case more is within the range of chance. For a clear yes you need more cases, or several runs of each.' },
    real: { note: 'A prompt as a file, and a test in the pipeline.', lines: py`
# prompts/returns/v7.md
---
model: claude-opus-5-6
effort: medium
owner: support-team
---
You are the returns assistant of the shop.
Answer in {language}, in at most three sentences.
Use only the policy between the tags. If it does not answer the question, say so.
<policy>{policy}</policy>

# tests/test_returns_prompt.py
import pytest

@pytest.mark.parametrize("case", load_cases("returns.jsonl"), ids=lambda c: c["id"])
def test_case(case):
    answer = run_prompt("returns/v7", **case["input"])
    for fact in case["must_contain"]:
        assert fact.lower() in answer.lower()
` },
    qs: [
      ['Someone changes the prompt in a web console, straight in production. What is the problem?', 'No test, no review, and nobody knows what was there before', 'It is too fast', 'None', 'A console is fine for trying. For release, the change takes the same way as code.'],
      ['Customers complain since yesterday. How do you find out whether the prompt is to blame?', 'Compare answers by prompt version in the log', 'Ask the model', 'Read the prompt aloud', 'Without the version in the log you can only guess.'],
      ['The provider retires your model. What do you do with the prompt?', 'Run your cases with the new model, and adjust', 'Nothing', 'Write it in capitals', 'Newer models follow instructions more literally. Old tricks can harm, so begin with fewer words.'],
    ],
    terms: [['Prompt version', 'Text, model and settings under one number.'], ['Test set', 'Cases with what a good answer has to contain.'], ['Regression', 'Something that worked and is broken now.'], ['A/B test', 'Two versions run side by side with real users.'], ['Prompt registry', 'A place that stores prompts and hands them out by version.']],
    deep: {
      plain: 'You change one sentence in the instructions, try it once, and it looks better. The next day three other things no longer work. With a program you would never release like that. A prompt deserves the same: write it down, test it, number it, and keep the way back open.',
      like: ['A recipe in a restaurant chain', [['The written recipe with a date', 'The prompt version'], ['A tasting by ten people', 'The test set'], ['One branch tries it first', 'The A/B test']], 'Cooks taste while they cook. A prompt has no taste, so without tests nobody notices.'],
      example: ['Version 8 of the returns prompt', [
        ['The wish', 'Answers should be shorter.', [['Average', '96 words']]],
        ['The test', '30 cases with old and new.', [['v7', '27/30'], ['v8', '24/30']]],
        ['The reason', 'The deadline is missing in the short answers. One sentence is added.', [['v8b', '28/30']]],
        ['The release', '10 per cent of customers, then all.', [['Average', '41 words']]],
      ]],
      myths: [['A prompt is only text, so it needs no tests', 'It is the part of your application with the widest effect and the least visible mistakes.'], ['There is a perfect wording', 'There is one that passes your cases with this model. Tomorrow it can be another.']],
      remember: 'A file, a number, a test set, and the version in every log line.',
      first: ['agentic/prompting', 'agentic/evaluation'],
      inside: [
        ['The parts', 'What is fixed (role, rules, examples) comes first, what changes (documents, question) last. That is easier to read, and the first part can be cached.'],
        ['The judge', 'Facts can be checked with code. For tone and completeness, a second model compares with a written rule. Check that judge against people from time to time.'],
        ['Chance', 'The same prompt does not always pass the same cases. Run each case several times, and look at the share.'],
        ['The way out', 'The running application picks the version from its settings. So going back is a change of one word.'],
      ],
      fails: [['The test set passes with 100 per cent, and customers complain', 'The cases are too easy or too old', 'Take real questions that went wrong, without names, and add some every week.']],
      traps: [['Add a sentence for each complaint', 'After a year the prompt has 3 000 words that contradict each other. Remove as often as you add, and test both.']],
      senior: [['Who may change a prompt?', 'Those who know the subject should write it, and developers keep the way it goes live. A pull request with the test result in it brings both together.']],
      security: ['A prompt is not a secret. Assume that users can get to read it, and put no keys or internal names into it.'],
      links: [['Claude: develop tests', `${CL}/test-and-evaluate/develop-tests`], ['OpenAI: evaluation best practices', 'https://developers.openai.com/api/docs/guides/evaluation-best-practices'], ['Langfuse: prompt management', 'https://langfuse.com/docs/prompt-management/overview']],
    },
  },
]
