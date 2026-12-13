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
    { id: 'cheat-devops', name: 'Git, Maven, CI/CD & AWS' },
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
  devops: 'cheat-devops',
};

// Card numbers that changed when a legacy sheet was renamed. The old DevOps sheet lost its Docker and Kubernetes parts
// (they have their own sheets), so #/devops/N goes to the card's new number ('25') or to the matching card elsewhere
// ('cheat-docker/9'). Numbers not listed are unchanged.
export const CARD_MOVED: Record<string, Record<number, string>> = {
  devops: {
    25: 'cheat-docker/1', 26: 'cheat-docker/2', 27: 'cheat-docker/3', 28: 'cheat-docker/6', 29: 'cheat-docker/5', 30: 'cheat-docker/7',
    31: 'cheat-docker/12', 32: 'cheat-docker/9', 33: 'cheat-docker/14', 34: 'cheat-docker/11', 35: 'cheat-docker/15', 36: 'cheat-docker/18',
    37: '25', 38: '26', 39: '27', 40: '28', 41: '29', 42: '30',
    43: '31', 44: '32', 45: '33', 46: '34', 47: 'cheat-kubernetes/1', 48: 'cheat-kubernetes/3',
    49: 'cheat-kubernetes/6', 50: 'cheat-kubernetes/26', 51: 'cheat-kubernetes/12', 52: 'cheat-kubernetes/10', 53: 'cheat-kubernetes/8', 54: 'cheat-kubernetes/6',
    55: 'cheat-kubernetes/26', 56: 'cheat-kubernetes/14', 57: 'cheat-kubernetes/28', 58: '35', 59: '36', 60: '37',
    61: '38', 62: '39', 63: '40', 64: '41', 65: '42', 66: '43',
    67: '44', 68: '45', 69: '46', 70: '47',
  },
};
