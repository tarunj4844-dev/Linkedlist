export type ListType = 'singly' | 'doubly' | 'circular';

export interface ListNode {
  id: string;
  value: number;
  address: string; // Simulated hexadecimal memory address, e.g., "0x3B2C"
}

export interface TempPointer {
  name: string;      // e.g., "curr", "prev", "temp", "newNode"
  nodeId: string | null;
  color: string;     // Tailwind color class, e.g., "bg-amber-500", "bg-emerald-500"
}

export interface SimulationStep {
  nodes: ListNode[];
  // Mapping of node ID -> next node ID.
  // In circular lists, the tail's next points back to head.
  nextPointers: Record<string, string | null>;
  // Mapping of node ID -> prev node ID (for doubly linked lists).
  prevPointers: Record<string, string | null>;
  headId: string | null;
  tailId: string | null;
  activeNodeId: string | null; // Node currently being inspected/traversed
  tempPointers: TempPointer[]; // Pointers like current, previous, temp
  description: string;         // Human-readable laboratory instruction/explanation
  codeLines: number[];         // Line indices of pseudocode to highlight
  actionType: 'create' | 'traverse' | 'link' | 'delete' | 'success' | 'idle';
}

export interface LabExercise {
  id: string;
  title: string;
  description: string;
  objective: string;
  initialNodes: number[];
  targetNodes: number[];
  operationsAllowed: ('insertHead' | 'insertTail' | 'insertIndex' | 'deleteHead' | 'deleteTail' | 'deleteIndex')[];
  hint: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}
