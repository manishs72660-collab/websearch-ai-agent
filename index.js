import express, { text } from "express";
import { GoogleGenAI } from "@google/genai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import dotenv from "dotenv";
import { Annotation, MemorySaver, MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { TavilySearch } from "@langchain/tavily";
dotenv.config();
const app = express();
app.use(express.json());
app.get("/", async (req, res) => {
  res.send("hello from server");
});

// const formatedarray=[];
// const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// app.post("/ai", async (req, res) => {
//   try {
//     const { input } = req.body;
//     formatedarray.push({role:"user",parts:[{text:input}]});
//     const response = await ai.models.generateContent({
//       model: "gemini-2.5-flash",
//       contents: formatedarray,
//       config: {
//         systemInstruction:
//           "You are an AI assistant. Your name is Jarvis.",
//       },
//     });
//     formatedarray.push({role:"model",parts:[{text:response.text}]});
//     return res.status(200).json({
//       ai: response.text,
//     });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({
//       error: "Something went wrong",
//     });
//   }
// });

// const llm = new ChatGoogleGenerativeAI({
//     model: "gemini-3.5-flash",
// })













const tool = new TavilySearch({
  maxResults: 5,
  topic: "general",
});


const tools=[tool];
const toolNode=new ToolNode(tools);


const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
}).bindTools(tools);

// const State=Annotation.Root({
//   prompt:Annotation,
//   aimsg:Annotation
// })



const mockLlm=async(state)=>{
  console.log(state);
    const aiMsg = await llm.invoke([
      {
        role: "system",
        content: "You are a ai assistant your nave is javris.",
      },
      ...state.messages,
    ]);
    return {messages:[aiMsg]};
}

const checkpointer=new MemorySaver();


const shouldcontinue=async(state)=>{
  const lastmessage=state.messages[state.messages.length-1];

   if (lastmessage.tool_calls?.length) {
    return "tools";
  }else{
    return "__end__";
  }
}



const graph=new StateGraph(MessagesAnnotation)
.addNode("mock_llm", mockLlm)
.addNode("tools",toolNode)
.addEdge("__start__", "mock_llm")
.addEdge("tools","mock_llm")
.addConditionalEdges("mock_llm",shouldcontinue)
.compile({checkpointer});


app.post("/ai", async (req, res) => {
  try {
    const { input } = req.body;
    const response=await graph.invoke({messages:[
      {role:"user",
        content:input,
      }
    ]},
    {configurable:{thread_id:"user123"}}
  )

    res.send(response.messages[response.messages.length-1].content);
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: "Something went wrong",
    });
  }
});






































// app.post("/ai", async (req, res) => {
//   try {
//     const { input } = req.body;
//     const aiMsg = await llm.invoke([
//       {
//         role: "system",
//         content: "You are a ai assistant your nave is javris.",
//       },
//       { role: "user", content: input },
//     ]);
//     console.log(aiMsg);
//     res.send(aiMsg.content);
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({
//       error: "Something went wrong",
//     });
//   }
// });

app.listen(3000, () => {
  console.log("serer started");
});
