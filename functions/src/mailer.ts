export interface Mailer{send(input:{to:string;briefId:string;code:string;link:string}):Promise<void>}
export class ConsoleMailer implements Mailer{async send(input:{to:string;briefId:string;code:string;link:string}){console.log(`[BriefReady] To ${input.to}: Brief ${input.briefId}, code ${input.code}, link ${input.link}`)}}
