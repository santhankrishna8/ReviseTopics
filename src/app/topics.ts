export type Topic = { id: string; name: string };
export type Group = { name: string; topics: Topic[] };

// Every sheet is one file: public/notes/<id>.txt, in the format described at the top of notes.ts.
// To add a sheet, write the file and list it here. The sidebar shows these groups in this order,
// and "next sheet" at the bottom of a page follows the same order.
export const GROUPS: Group[] = [
  { name: 'Start here', topics: [
    { id: 'missed', name: 'Most Asked Questions' },
    { id: 'cheat-scenarios', name: 'Project & Scenario Answers' },
  ] },
  { name: 'Java & Backend', topics: [
    { id: 'cheat-java', name: 'Java' },
    { id: 'cheat-collections', name: 'Collections & HashMap' },
    { id: 'cheat-java-streams', name: 'Streams & Lambdas' },
    { id: 'cheat-spring-boot', name: 'Spring Boot' },
    { id: 'cheat-rest', name: 'REST APIs & JSON' },
    { id: 'cheat-hibernate', name: 'Hibernate & JPA' },
    { id: 'cheat-spring-security', name: 'Spring Security & JWT' },
    { id: 'cheat-junit-mockito', name: 'JUnit & Mockito' },
    { id: 'cheat-sql', name: 'SQL' },
    { id: 'cheat-kafka', name: 'Kafka' },
    { id: 'cheat-caching', name: 'Caching & Redis' },
  ] },
  { name: 'Frontend', topics: [
    { id: 'cheat-angular', name: 'Angular' },
    { id: 'cheat-typescript', name: 'TypeScript' },
    { id: 'cheat-javascript', name: 'JavaScript' },
    { id: 'cheat-html-css', name: 'HTML & CSS' },
  ] },
  { name: 'AI Engineering', topics: [
    { id: 'cheat-llm', name: 'LLM Fundamentals' },
    { id: 'cheat-prompting', name: 'Prompting & LLM APIs' },
    { id: 'cheat-fine-tuning', name: 'Fine-Tuning' },
    { id: 'cheat-rag', name: 'RAG' },
    { id: 'cheat-agents', name: 'Agents & MCP' },
    { id: 'cheat-evals', name: 'LLM Evals' },
    { id: 'cheat-ml', name: 'ML Basics & Metrics' },
    { id: 'cheat-ai-system-design', name: 'AI System Design' },
    { id: 'cheat-python', name: 'Python' },
    { id: 'cheat-fastapi', name: 'FastAPI' },
  ] },
  { name: 'Design & Infrastructure', topics: [
    { id: 'cheat-system-design', name: 'System Design' },
    { id: 'cheat-lld', name: 'Low-Level Design' },
    { id: 'cheat-dsa', name: 'DSA' },
    { id: 'devops', name: 'Git, Maven, CI/CD & AWS' },
    { id: 'cheat-docker', name: 'Docker' },
    { id: 'cheat-kubernetes', name: 'Kubernetes' },
    { id: 'cheat-terraform', name: 'Terraform' },
    { id: 'cheat-networking', name: 'Networking' },
    { id: 'cheat-linux', name: 'Linux & Production Debugging' },
  ] },
  { name: 'Coding practice', topics: [
    { id: 'cheat-java-coding', name: 'Java Coding Questions' },
    { id: 'cheat-java-output', name: 'Java Output Questions' },
    { id: 'cheat-sql-queries', name: 'SQL Query Questions' },
  ] },
];
export const SHEETS: Topic[] = GROUPS.flatMap(g => g.topics);

// Old links from when each area also had long-form notes (#/spring-boot/03) open the matching cheat sheet.
export const MOVED: Record<string, string> = {
  java: 'cheat-java', 'java-streams': 'cheat-java-streams', 'spring-boot': 'cheat-spring-boot', rest: 'cheat-rest',
  hibernate: 'cheat-hibernate', testing: 'cheat-junit-mockito', sql: 'cheat-sql', angular: 'cheat-angular',
  typescript: 'cheat-typescript', javascript: 'cheat-javascript', 'html-css': 'cheat-html-css',
  'llm-apis': 'cheat-prompting', 'llm-architecture': 'cheat-llm', 'fine-tuning': 'cheat-fine-tuning', rag: 'cheat-rag', 'rag-2': 'cheat-rag',
  agents: 'cheat-agents', evals: 'cheat-evals', 'ml-basics': 'cheat-ml', python: 'cheat-python', fastapi: 'cheat-fastapi',
  security: 'cheat-spring-security', caching: 'cheat-caching', dsa: 'cheat-dsa', 'dsa-2': 'cheat-dsa', 'dsa-3': 'cheat-dsa',
};
