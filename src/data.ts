import { QuizQuestion, LabExercise, ListType } from './types';

export interface CodeTemplate {
  title: string;
  lines: string[];
}

export const PSEUDOCODE: Record<ListType, Record<string, CodeTemplate>> = {
  singly: {
    insertHead: {
      title: 'Insert At Head (Singly)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (head == NULL) {',
        '    head = newNode;',
        '    tail = newNode;',
        '} else {',
        '    newNode->next = head;',
        '    head = newNode;',
        '}'
      ]
    },
    insertTail: {
      title: 'Insert At Tail (Singly)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (head == NULL) {',
        '    head = newNode;',
        '    tail = newNode;',
        '} else {',
        '    tail->next = newNode;',
        '    tail = newNode;',
        '}'
      ]
    },
    insertIndex: {
      title: 'Insert At Index (Singly)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (index == 0) {',
        '    newNode->next = head;',
        '    head = newNode;',
        '} else {',
        '    Node* temp = head;',
        '    for (int i = 0; i < index - 1; i++)',
        '        temp = temp->next;',
        '    newNode->next = temp->next;',
        '    temp->next = newNode;',
        '}'
      ]
    },
    deleteHead: {
      title: 'Delete From Head (Singly)',
      lines: [
        'if (head == NULL) return;',
        'Node* temp = head;',
        'head = head->next;',
        'delete temp;',
        'if (head == NULL)',
        '    tail = NULL;'
      ]
    },
    deleteTail: {
      title: 'Delete From Tail (Singly)',
      lines: [
        'if (head == NULL) return;',
        'if (head->next == NULL) {',
        '    delete head;',
        '    head = NULL; tail = NULL;',
        '} else {',
        '    Node* temp = head;',
        '    while (temp->next != tail)',
        '        temp = temp->next;',
        '    delete tail;',
        '    temp->next = NULL;',
        '    tail = temp;',
        '}'
      ]
    },
    deleteIndex: {
      title: 'Delete At Index (Singly)',
      lines: [
        'if (head == NULL) return;',
        'if (index == 0) {',
        '    Node* temp = head;',
        '    head = head->next;',
        '    delete temp;',
        '} else {',
        '    Node* prev = head;',
        '    for (int i = 0; i < index - 1; i++)',
        '        prev = prev->next;',
        '    Node* curr = prev->next;',
        '    prev->next = curr->next;',
        '    if (curr == tail) tail = prev;',
        '    delete curr;',
        '}'
      ]
    },
    search: {
      title: 'Search Value (Singly)',
      lines: [
        'Node* curr = head;',
        'while (curr != NULL) {',
        '    if (curr->data == val)',
        '        return curr; // Found!',
        '    curr = curr->next;',
        '}',
        'return NULL; // Not Found'
      ]
    },
    reverse: {
      title: 'Reverse List (Singly)',
      lines: [
        'Node* prev = NULL;',
        'Node* curr = head;',
        'Node* next = NULL;',
        'tail = head;',
        'while (curr != NULL) {',
        '    next = curr->next;',
        '    curr->next = prev;',
        '    prev = curr;',
        '    curr = next;',
        '}',
        'head = prev;'
      ]
    }
  },
  doubly: {
    insertHead: {
      title: 'Insert At Head (Doubly)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (head == NULL) {',
        '    head = newNode; tail = newNode;',
        '} else {',
        '    newNode->next = head;',
        '    head->prev = newNode;',
        '    head = newNode;',
        '}'
      ]
    },
    insertTail: {
      title: 'Insert At Tail (Doubly)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (head == NULL) {',
        '    head = newNode; tail = newNode;',
        '} else {',
        '    tail->next = newNode;',
        '    newNode->prev = tail;',
        '    tail = newNode;',
        '}'
      ]
    },
    insertIndex: {
      title: 'Insert At Index (Doubly)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (index == 0) {',
        '    newNode->next = head; head->prev = newNode;',
        '    head = newNode;',
        '} else {',
        '    Node* temp = head;',
        '    for (int i = 0; i < index - 1; i++)',
        '        temp = temp->next;',
        '    newNode->next = temp->next;',
        '    newNode->prev = temp;',
        '    if (temp->next != NULL)',
        '        temp->next->prev = newNode;',
        '    temp->next = newNode;',
        '}'
      ]
    },
    deleteHead: {
      title: 'Delete From Head (Doubly)',
      lines: [
        'if (head == NULL) return;',
        'Node* temp = head;',
        'head = head->next;',
        'if (head != NULL)',
        '    head->prev = NULL;',
        'else tail = NULL;',
        'delete temp;'
      ]
    },
    deleteTail: {
      title: 'Delete From Tail (Doubly)',
      lines: [
        'if (tail == NULL) return;',
        'Node* temp = tail;',
        'tail = tail->prev;',
        'if (tail != NULL)',
        '    tail->next = NULL;',
        'else head = NULL;',
        'delete temp;'
      ]
    },
    deleteIndex: {
      title: 'Delete At Index (Doubly)',
      lines: [
        'if (head == NULL) return;',
        'if (index == 0) {',
        '    Node* temp = head;',
        '    head = head->next;',
        '    if (head) head->prev = NULL;',
        '    delete temp;',
        '} else {',
        '    Node* curr = head;',
        '    for (int i = 0; i < index; i++)',
        '        curr = curr->next;',
        '    curr->prev->next = curr->next;',
        '    if (curr->next != NULL)',
        '        curr->next->prev = curr->prev;',
        '    else tail = curr->prev;',
        '    delete curr;',
        '}'
      ]
    },
    search: {
      title: 'Search Value (Doubly)',
      lines: [
        'Node* curr = head;',
        'while (curr != NULL) {',
        '    if (curr->data == val)',
        '        return curr;',
        '    curr = curr->next;',
        '}',
        'return NULL;'
      ]
    },
    reverse: {
      title: 'Reverse List (Doubly)',
      lines: [
        'Node* curr = head;',
        'Node* temp = NULL;',
        'tail = head;',
        'while (curr != NULL) {',
        '    temp = curr->prev;',
        '    curr->prev = curr->next;',
        '    curr->next = temp;',
        '    curr = curr->prev;',
        '}',
        'if (temp != NULL)',
        '    head = temp->prev;'
      ]
    }
  },
  circular: {
    insertHead: {
      title: 'Insert At Head (Circular)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (head == NULL) {',
        '    head = newNode; tail = newNode;',
        '    newNode->next = head;',
        '} else {',
        '    newNode->next = head;',
        '    tail->next = newNode;',
        '    head = newNode;',
        '}'
      ]
    },
    insertTail: {
      title: 'Insert At Tail (Circular)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (head == NULL) {',
        '    head = newNode; tail = newNode;',
        '    newNode->next = head;',
        '} else {',
        '    tail->next = newNode;',
        '    newNode->next = head;',
        '    tail = newNode;',
        '}'
      ]
    },
    insertIndex: {
      title: 'Insert At Index (Circular)',
      lines: [
        'Node* newNode = new Node(val);',
        'if (index == 0) {',
        '    newNode->next = head;',
        '    tail->next = newNode;',
        '    head = newNode;',
        '} else {',
        '    Node* temp = head;',
        '    for (int i = 0; i < index - 1; i++)',
        '        temp = temp->next;',
        '    newNode->next = temp->next;',
        '    temp->next = newNode;',
        '    if (temp == tail) tail = newNode;',
        '}'
      ]
    },
    deleteHead: {
      title: 'Delete From Head (Circular)',
      lines: [
        'if (head == NULL) return;',
        'Node* temp = head;',
        'if (head == tail) {',
        '    head = NULL; tail = NULL;',
        '} else {',
        '    head = head->next;',
        '    tail->next = head;',
        '}',
        'delete temp;'
      ]
    },
    deleteTail: {
      title: 'Delete From Tail (Circular)',
      lines: [
        'if (head == NULL) return;',
        'Node* temp = head;',
        'if (head == tail) {',
        '    delete head;',
        '    head = NULL; tail = NULL;',
        '} else {',
        '    while (temp->next != tail)',
        '        temp = temp->next;',
        '    delete tail;',
        '    temp->next = head;',
        '    tail = temp;',
        '}'
      ]
    },
    deleteIndex: {
      title: 'Delete At Index (Circular)',
      lines: [
        'if (head == NULL) return;',
        'if (index == 0) {',
        '    Node* temp = head;',
        '    head = head->next;',
        '    tail->next = head;',
        '    delete temp;',
        '} else {',
        '    Node* prev = head;',
        '    for (int i = 0; i < index - 1; i++)',
        '        prev = prev->next;',
        '    Node* curr = prev->next;',
        '    prev->next = curr->next;',
        '    if (curr == tail) tail = prev;',
        '    delete curr;',
        '}'
      ]
    },
    search: {
      title: 'Search Value (Circular)',
      lines: [
        'if (head == NULL) return NULL;',
        'Node* curr = head;',
        'do {',
        '    if (curr->data == val) return curr;',
        '    curr = curr->next;',
        '} while (curr != head);',
        'return NULL;'
      ]
    },
    reverse: {
      title: 'Reverse List (Circular)',
      lines: [
        'if (head == NULL) return;',
        'Node* prev = tail;',
        'Node* curr = head;',
        'Node* next = NULL;',
        'do {',
        '    next = curr->next;',
        '    curr->next = prev;',
        '    prev = curr;',
        '    curr = next;',
        '} while (curr != head);',
        'tail = head;',
        'head = prev;'
      ]
    }
  }
};

export const COMPLEXITIES: Record<ListType, Array<{ operation: string; time: string; space: string; explanation: string }>> = {
  singly: [
    { operation: 'Access / Search', time: 'O(N)', space: 'O(1)', explanation: 'Requires traversing nodes sequentially from the Head.' },
    { operation: 'Insert at Head', time: 'O(1)', space: 'O(1)', explanation: 'Singly linked nodes can link directly to the current Head instantly.' },
    { operation: 'Insert at Tail', time: 'O(1) with Tail', space: 'O(1)', explanation: 'If a Tail pointer exists, we can link Tail->next instantly; otherwise O(N).' },
    { operation: 'Insert at Index / Mid', time: 'O(N)', space: 'O(1)', explanation: 'Requires O(N) traversal to reach index - 1 before splitting/linking.' },
    { operation: 'Delete from Head', time: 'O(1)', space: 'O(1)', explanation: 'Update Head pointer to head->next and deallocate old Head.' },
    { operation: 'Delete from Tail', time: 'O(N)', space: 'O(1)', explanation: 'Requires scanning from Head to find the second-to-last node, even if Tail pointer exists.' },
  ],
  doubly: [
    { operation: 'Access / Search', time: 'O(N)', space: 'O(1)', explanation: 'Requires traversal. Can search from head or tail, but still linear on average.' },
    { operation: 'Insert at Head', time: 'O(1)', space: 'O(1)', explanation: 'Set newNode->next = head and head->prev = newNode; constant time.' },
    { operation: 'Insert at Tail', time: 'O(1)', space: 'O(1)', explanation: 'Double pointers make inserting after Tail immediate without searching.' },
    { operation: 'Insert at Index / Mid', time: 'O(N)', space: 'O(1)', explanation: 'Traverse to index. If index is near tail, we can traverse backwards.' },
    { operation: 'Delete from Head', time: 'O(1)', space: 'O(1)', explanation: 'Update Head and set the new head->prev to NULL.' },
    { operation: 'Delete from Tail', time: 'O(1)', space: 'O(1)', explanation: 'Tail->prev gives second-to-last node immediately! Fast tail deletion, unlike Singly List!' },
  ],
  circular: [
    { operation: 'Access / Search', time: 'O(N)', space: 'O(1)', explanation: 'Traverse sequential nodes, stopping when we wrap back to Head.' },
    { operation: 'Insert at Head', time: 'O(1)', space: 'O(1)', explanation: 'We update Head and then Tail->next to point back to the new Head.' },
    { operation: 'Insert at Tail', time: 'O(1)', space: 'O(1)', explanation: 'Direct Tail updates with pointer adjustment. Tail->next points to Head.' },
    { operation: 'Insert at Index / Mid', time: 'O(N)', space: 'O(1)', explanation: 'Requires scanning to target position before inserting.' },
    { operation: 'Delete from Head', time: 'O(1)', space: 'O(1)', explanation: 'Update Head and modify Tail->next to point to the new Head.' },
    { operation: 'Delete from Tail', time: 'O(N)', space: 'O(1)', explanation: 'Must scan Singly-Circular list to find node pointing to Tail.' },
  ]
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: "What is the primary visual difference between a Singly Linked List and a Doubly Linked List?",
    options: [
      "Singly Linked List elements are stored in contiguous memory.",
      "Doubly Linked List nodes contain both 'next' and 'prev' pointers, enabling bidirectional traversal.",
      "Singly Linked List nodes cannot store null pointers.",
      "Doubly Linked Lists always point the tail's next back to the head."
    ],
    correctAnswer: 1,
    explanation: "A Doubly Linked List node has pointers to both the next node and the previous node, allowing traversal in both directions, whereas a Singly Linked List only has a 'next' pointer."
  },
  {
    id: 2,
    question: "Why is deleting the tail node O(N) in a Singly Linked List with a tail pointer, but O(1) in a Doubly Linked List?",
    options: [
      "Singly Linked Lists do not support tail pointers.",
      "In a Singly Linked List, you must traverse from Head to find the second-to-last node to update its 'next' to NULL. In a Doubly Linked List, you can access the second-to-last node immediately using tail->prev.",
      "Singly Linked Lists do not allow memory deallocation.",
      "Doubly Linked Lists use more storage blocks which makes calculations faster."
    ],
    correctAnswer: 1,
    explanation: "To delete the tail in a Singly Linked List, you must update the node before the tail to point to NULL. Finding this node requires traversing the entire list. In a Doubly Linked List, tail->prev gives this node instantly in O(1) time."
  },
  {
    id: 3,
    question: "What does the 'next' pointer of the tail node point to in a Circular Singly Linked List?",
    options: [
      "NULL / nullptr",
      "The second node in the list",
      "The Head node of the list",
      "itself"
    ],
    correctAnswer: 2,
    explanation: "In a Circular Linked List, the 'next' pointer of the tail node wraps back to point to the Head node, forming a closed continuous ring."
  },
  {
    id: 4,
    question: "How are linked list nodes stored in system memory compared to standard Arrays?",
    options: [
      "Linked lists are stored contiguously, whereas array elements are scattered.",
      "Both are stored in sequential, contiguous memory blocks.",
      "Array elements are allocated at random locations in the heap.",
      "Linked list nodes are allocated dynamically at non-contiguous memory locations (scattered), linked via pointers, whereas arrays are contiguous."
    ],
    correctAnswer: 3,
    explanation: "Linked list nodes are allocated dynamically on the heap at separate memory addresses. They do not need to be contiguous because pointers link them together. Arrays, on the other hand, require a single contiguous block of memory."
  },
  {
    id: 5,
    question: "Under which condition does Inserting a node at Head take O(1) constant time in all linked list variants?",
    options: [
      "Only if the list is sorted.",
      "Under all conditions, since we only need to update pointers at the head, requiring no traversals.",
      "Only if the linked list size is less than 100.",
      "Only when we have a doubly circular linked list."
    ],
    correctAnswer: 1,
    explanation: "Inserting at the head is a constant-time O(1) operation because it only involves modifying head-level pointer linkages, requiring zero node traversal regardless of the total list size."
  }
];

export const LAB_EXERCISES: LabExercise[] = [
  {
    id: 'ex-sorted',
    title: 'Lab Task 1: Building a Sorted Sequence',
    description: 'Data structures frequently require sorted elements for efficient retrieval. Your task is to transition the list from the starting values into a sorted ascending sequence.',
    objective: 'Recreate a list with sorted elements: [10, 20, 30, 40]',
    initialNodes: [30, 10],
    targetNodes: [10, 20, 30, 40],
    operationsAllowed: ['insertHead', 'insertTail', 'insertIndex', 'deleteHead', 'deleteTail', 'deleteIndex'],
    hint: 'Use Head/Tail insertions and Index insertions (e.g., insert 20 at index 1, and insert 40 at index 3 or tail).'
  },
  {
    id: 'ex-stack',
    title: 'Lab Task 2: Emulate Stack (LIFO) Operations',
    description: 'A Stack can be implemented using a Singly Linked List. In this LIFO (Last In First Out) system, push and pop operations must always take place at the HEAD of the list for guaranteed O(1) time complexity.',
    objective: 'Starting with [40, 50], push 30 and pop 40 to result in [30, 50]',
    initialNodes: [40, 50],
    targetNodes: [30, 50],
    operationsAllowed: ['insertHead', 'deleteHead'],
    hint: 'First, perform insertHead(30) so the list becomes [30, 40, 50]. Then, since 40 is at index 1, can you pop it? Wait, under the rules of Stacks, we pop from head. To emulate pop, delete the head. Let\'s see: if we pop from head, we get [40, 50]. If we push 30 first we have [30, 40, 50]. If we pop 40, we\'d have to delete 40 which is in the middle, or pop 30 and then push something? To make [30, 50] from [40, 50] with only Head operations: Delete from head (removes 40, leaves [50]), then Insert 30 at head (leaves [30, 50]). Excellent!'
  },
  {
    id: 'ex-palindrome',
    title: 'Lab Task 3: Node Elimination Challenge',
    description: 'Clean up a redundant list of values by performing precise indexed deletions. Master referencing positions by index.',
    objective: 'Transform the list [15, 99, 25, 45, 99] to [15, 25, 45] by deleting the redundant nodes.',
    initialNodes: [15, 99, 25, 45, 99],
    targetNodes: [15, 25, 45],
    operationsAllowed: ['deleteIndex', 'deleteTail'],
    hint: 'First delete the tail (removes 99 at the end), leaving [15, 99, 25, 45]. Then delete at index 1 (removes 99 in the middle), leaving [15, 25, 45].'
  }
];
