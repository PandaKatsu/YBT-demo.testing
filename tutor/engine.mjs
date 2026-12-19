import {getLlama,LlamaChatSession} from 'node-llama-cpp'
let model
export async function teach(file,systemPrompt,input){
 model??=await (await getLlama({gpu:false,build:'never'})).loadModel({modelPath:file})
 const context=await model.createContext({contextSize:3072,threads:2})
 try{
  const session=new LlamaChatSession({contextSequence:context.getSequence(),systemPrompt})
  return await session.prompt(input,{temperature:0,maxTokens:190,signal:AbortSignal.timeout(65000)})
 }finally{await context.dispose()}
}
