/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Search, 
  RefreshCw, 
  Award, 
  Check, 
  X, 
  HelpCircle, 
  Info, 
  BookOpen, 
  Cpu, 
  Layers, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle as QuizIcon,
  Flame,
  Binary
} from 'lucide-react';
import { ListType, ListNode, TempPointer, SimulationStep } from './types';
import { PSEUDOCODE, COMPLEXITIES, QUIZ_QUESTIONS, LAB_EXERCISES } from './data';

// Helper to generate a random 16-bit hex address for dynamic memory simulation
const generateHexAddress = (): string => {
  const hex = Math.floor(Math.random() * 65535).toString(16).toUpperCase().padStart(4, '0');
  return `0x${hex}`;
};

export default function App() {
  // --- CORE UI STATE ---
  const [activeTab, setActiveTab] = useState<'simulator' | 'tasks' | 'quiz' | 'complexity'>('simulator');
  const [listType, setListType] = useState<ListType>('singly');
  
  // --- NODE AND LIST STATES ---
  const [nodes, setNodes] = useState<ListNode[]>([]);
  const [nextPointers, setNextPointers] = useState<Record<string, string | null>>({});
  const [prevPointers, setPrevPointers] = useState<Record<string, string | null>>({});
  const [headId, setHeadId] = useState<string | null>(null);
  const [tailId, setTailId] = useState<string | null>(null);

  // --- CONTROL PANEL INPUTS ---
  const [nodeValueInput, setNodeValueInput] = useState<string>('15');
  const [nodeIndexInput, setNodeIndexInput] = useState<string>('1');
  const [searchValueInput, setSearchValueInput] = useState<string>('30');

  // --- SIMULATION RUNTIME STATE ---
  const [simulationSteps, setSimulationSteps] = useState<SimulationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1500); // ms delay
  const [activeOperationName, setActiveOperationName] = useState<string>('');

  // --- LAB TASKS & QUIZ STATE ---
  const [activeExerciseId, setActiveExerciseId] = useState<string>('ex-sorted');
  const [exercisePassed, setExercisePassed] = useState<boolean>(false);
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);

  // Interval Ref for playback
  const playbackIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // --- RUNTIME LOGS STATE ---
  const getTimestamp = () => {
    const now = new Date();
    const hrs = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');
    const secs = now.getSeconds().toString().padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string, type: 'SYSTEM' | 'OPER' | 'MEM' | 'QUIZ' | 'ERROR' = 'OPER') => {
    const ts = getTimestamp();
    setLogs(prev => [...prev, `[${ts}] ${type}: ${message}`]);
  };

  // --- INITIALIZE DEFAULT LIST ---
  useEffect(() => {
    resetToDefaultList();
  }, [listType]);

  const resetToDefaultList = () => {
    // Stop any active simulations
    stopSimulation();

    // Create 4 standard default nodes
    const node1: ListNode = { id: 'n1', value: 10, address: '0x1A4F' };
    const node2: ListNode = { id: 'n2', value: 20, address: '0x3D2C' };
    const node3: ListNode = { id: 'n3', value: 30, address: '0x5B8E' };
    const node4: ListNode = { id: 'n4', value: 40, address: '0x8F9A' };

    const initialNodes = [node1, node2, node3, node4];

    const initialNext: Record<string, string | null> = {
      'n1': 'n2',
      'n2': 'n3',
      'n3': 'n4',
      'n4': listType === 'circular' ? 'n1' : null
    };

    const initialPrev: Record<string, string | null> = {
      'n1': null,
      'n2': 'n1',
      'n3': 'n2',
      'n4': 'n3'
    };

    setNodes(initialNodes);
    setNextPointers(initialNext);
    setPrevPointers(initialPrev);
    setHeadId('n1');
    setTailId('n4');
    setExercisePassed(false);
    
    // Add initialization logs
    const ts = getTimestamp();
    setLogs([
      `[${ts}] SYSTEM: Initializing heap memory at 0x0400...`,
      `[${ts}] SYSTEM: Linked list VM object mapped. Default sequence loaded.`,
      `[${ts}] OPER: List type set to ${listType.toUpperCase()}_LINKED.`
    ]);
  };

  // --- HELPERS FOR ORDERING NODES ---
  const getOrderedNodeIds = (
    currentNodes: ListNode[],
    nextPtrs: Record<string, string | null>,
    hId: string | null
  ): string[] => {
    if (!hId) return [];
    const ordered: string[] = [];
    let curr: string | null = hId;
    const visited = new Set<string>();

    while (curr && !visited.has(curr)) {
      ordered.push(curr);
      visited.add(curr);
      const next = nextPtrs[curr];
      if (listType === 'circular' && next === hId) {
        break; // Circular complete loop
      }
      curr = next;
    }
    return ordered;
  };

  const getOrderedNodes = (): ListNode[] => {
    const orderedIds = getOrderedNodeIds(nodes, nextPointers, headId);
    return orderedIds.map(id => nodes.find(n => n.id === id)!).filter(Boolean);
  };

  const orderedNodes = getOrderedNodes();

  // --- PLAYBACK CONTROL ENGINE ---
  useEffect(() => {
    if (isPlaying) {
      playbackIntervalRef.current = setInterval(() => {
        handleStepForward();
      }, playbackSpeed);
    } else {
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
      }
    }
    return () => {
      if (playbackIntervalRef.current) {
        clearInterval(playbackIntervalRef.current);
      }
    };
  }, [isPlaying, currentStepIndex, simulationSteps, playbackSpeed]);

  const stopSimulation = () => {
    setIsPlaying(false);
    setSimulationSteps([]);
    setCurrentStepIndex(-1);
    setActiveOperationName('');
  };

  const startSimulation = (steps: SimulationStep[], opName: string) => {
    if (steps.length === 0) return;
    setSimulationSteps(steps);
    setCurrentStepIndex(0);
    setActiveOperationName(opName);
    setIsPlaying(true);
  };

  const handleStepForward = () => {
    if (currentStepIndex < simulationSteps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      // Completed last step! Commit final state and exit simulation
      const finalStep = simulationSteps[simulationSteps.length - 1];
      setNodes(finalStep.nodes);
      setNextPointers(finalStep.nextPointers);
      setPrevPointers(finalStep.prevPointers);
      setHeadId(finalStep.headId);
      setTailId(finalStep.tailId);
      stopSimulation();
    }
  };

  const handleStepBackward = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const handleSkipToFinish = () => {
    if (simulationSteps.length > 0) {
      const finalStep = simulationSteps[simulationSteps.length - 1];
      setNodes(finalStep.nodes);
      setNextPointers(finalStep.nextPointers);
      setPrevPointers(finalStep.prevPointers);
      setHeadId(finalStep.headId);
      setTailId(finalStep.tailId);
      stopSimulation();
    }
  };

  // --- SIMULATION STEP GENERATORS ---

  const handleInsertHead = () => {
    const val = parseInt(nodeValueInput, 10);
    if (isNaN(val)) return;

    const newId = `node_${Date.now()}`;
    const newAddress = generateHexAddress();
    const newNode: ListNode = { id: newId, value: val, address: newAddress };
    addLog(`InsertHead(${val}) initiated. Malloc() called. Address: ${newAddress}`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    // --- STEP 1: Memory Allocation ---
    steps.push({
      nodes: [...baseNodes, newNode],
      nextPointers: { ...baseNext, [newId]: null },
      prevPointers: { ...basePrev, [newId]: null },
      headId,
      tailId,
      activeNodeId: newId,
      tempPointers: [{ name: 'newNode', nodeId: newId, color: 'bg-emerald-500' }],
      description: `Step 1: Dynamically allocate a new Node on the heap. Assign Value = ${val} and initialize pointers to NULL. Memory Address: ${newAddress}`,
      codeLines: [0],
      actionType: 'create'
    });

    // --- STEP 2: Empty Check ---
    if (headId === null) {
      const nextMap = { [newId]: listType === 'circular' ? newId : null };
      const prevMap = { [newId]: null };

      steps.push({
        nodes: [...baseNodes, newNode],
        nextPointers: nextMap,
        prevPointers: prevMap,
        headId: newId,
        tailId: newId,
        activeNodeId: newId,
        tempPointers: [{ name: 'newNode', nodeId: newId, color: 'bg-emerald-500' }],
        description: `Step 2: List is empty (head == NULL). Set both Head and Tail pointers to the new node.`,
        codeLines: [1, 2, 3],
        actionType: 'link'
      });
    } else {
      // --- STEP 2: Link newNode->next to Head ---
      const step2Next = { ...baseNext, [newId]: headId };
      const step2Prev = { ...basePrev };
      if (listType === 'circular') {
        step2Next[newId] = headId;
      }

      steps.push({
        nodes: [...baseNodes, newNode],
        nextPointers: step2Next,
        prevPointers: step2Prev,
        headId,
        tailId,
        activeNodeId: newId,
        tempPointers: [
          { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
          { name: 'head', nodeId: headId, color: 'bg-indigo-500' }
        ],
        description: `Step 2: Link newNode's 'next' pointer to the current Head node (${nodes.find(n => n.id === headId)?.value} at ${nodes.find(n => n.id === headId)?.address}).`,
        codeLines: listType === 'circular' ? [4, 5] : [5],
        actionType: 'link'
      });

      // --- STEP 3: Link Head->prev (Doubly Only) or Tail->next (Circular Only) ---
      let step3Next = { ...step2Next };
      let step3Prev = { ...step2Prev };

      if (listType === 'doubly') {
        step3Prev[headId] = newId;
        steps.push({
          nodes: [...baseNodes, newNode],
          nextPointers: step3Next,
          prevPointers: step3Prev,
          headId,
          tailId,
          activeNodeId: headId,
          tempPointers: [
            { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
            { name: 'head', nodeId: headId, color: 'bg-indigo-500' }
          ],
          description: `Step 3 (Doubly): Link the previous Head's 'prev' pointer backward to the new node.`,
          codeLines: [5, 6],
          actionType: 'link'
        });
      } else if (listType === 'circular' && tailId) {
        step3Next[tailId] = newId;
        steps.push({
          nodes: [...baseNodes, newNode],
          nextPointers: step3Next,
          prevPointers: step3Prev,
          headId,
          tailId,
          activeNodeId: tailId,
          tempPointers: [
            { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
            { name: 'tail', nodeId: tailId, color: 'bg-rose-500' }
          ],
          description: `Step 3 (Circular): Update the Tail node's 'next' pointer to complete the circle, referencing the new Head.`,
          codeLines: [6, 7],
          actionType: 'link'
        });
      }

      // --- STEP 4: Update Head ---
      steps.push({
        nodes: [newNode, ...baseNodes],
        nextPointers: step3Next,
        prevPointers: step3Prev,
        headId: newId,
        tailId,
        activeNodeId: newId,
        tempPointers: [{ name: 'head', nodeId: newId, color: 'bg-indigo-500' }],
        description: `Step 4: Update the Head pointer to point to the new node, officially placing it at the front of the list.`,
        codeLines: listType === 'circular' ? [8] : (listType === 'doubly' ? [7] : [6]),
        actionType: 'success'
      });
    }

    startSimulation(steps, 'Insert Head');
  };

  const handleInsertTail = () => {
    const val = parseInt(nodeValueInput, 10);
    if (isNaN(val)) return;

    const newId = `node_${Date.now()}`;
    const newAddress = generateHexAddress();
    const newNode: ListNode = { id: newId, value: val, address: newAddress };
    addLog(`InsertTail(${val}) initiated. Malloc() called. Address: ${newAddress}`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    // --- STEP 1: Allocate ---
    steps.push({
      nodes: [...baseNodes, newNode],
      nextPointers: { ...baseNext, [newId]: null },
      prevPointers: { ...basePrev, [newId]: null },
      headId,
      tailId,
      activeNodeId: newId,
      tempPointers: [{ name: 'newNode', nodeId: newId, color: 'bg-emerald-500' }],
      description: `Step 1: Allocate a new tail node. Value = ${val}, Address = ${newAddress}.`,
      codeLines: [0],
      actionType: 'create'
    });

    // --- STEP 2: Empty Check ---
    if (headId === null) {
      const nextMap = { [newId]: listType === 'circular' ? newId : null };
      steps.push({
        nodes: [newNode],
        nextPointers: nextMap,
        prevPointers: { [newId]: null },
        headId: newId,
        tailId: newId,
        activeNodeId: newId,
        tempPointers: [{ name: 'newNode', nodeId: newId, color: 'bg-emerald-500' }],
        description: `Step 2: List is empty. Set Head and Tail to point to the new node.`,
        codeLines: [1, 2, 3],
        actionType: 'link'
      });
    } else {
      // --- STEP 2: Link tail->next to newNode ---
      const step2Next = { ...baseNext, [tailId!]: newId };
      const step2Prev = { ...basePrev };
      if (listType === 'circular') {
        // Link new node to head to keep circular property
        step2Next[newId] = headId;
      }

      steps.push({
        nodes: [...baseNodes, newNode],
        nextPointers: step2Next,
        prevPointers: step2Prev,
        headId,
        tailId,
        activeNodeId: tailId,
        tempPointers: [
          { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
          { name: 'tail', nodeId: tailId, color: 'bg-rose-500' }
        ],
        description: `Step 2: Link current Tail's 'next' pointer to point to the new node.`,
        codeLines: [5],
        actionType: 'link'
      });

      // --- STEP 3: Link NewNode's pointers (Doubly / Circular) ---
      let step3Next = { ...step2Next };
      let step3Prev = { ...step2Prev };

      if (listType === 'doubly') {
        step3Prev[newId] = tailId;
        steps.push({
          nodes: [...baseNodes, newNode],
          nextPointers: step3Next,
          prevPointers: step3Prev,
          headId,
          tailId,
          activeNodeId: newId,
          tempPointers: [
            { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
            { name: 'tail', nodeId: tailId, color: 'bg-rose-500' }
          ],
          description: `Step 3 (Doubly): Set the new node's 'prev' pointer back to the old Tail node.`,
          codeLines: [5, 6],
          actionType: 'link'
        });
      } else if (listType === 'circular') {
        steps.push({
          nodes: [...baseNodes, newNode],
          nextPointers: step3Next,
          prevPointers: step3Prev,
          headId,
          tailId,
          activeNodeId: newId,
          tempPointers: [
            { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
            { name: 'head', nodeId: headId, color: 'bg-indigo-500' }
          ],
          description: `Step 3 (Circular): Set the new Tail node's 'next' to point back to the Head node.`,
          codeLines: [6, 7],
          actionType: 'link'
        });
      }

      // --- STEP 4: Update Tail pointer ---
      steps.push({
        nodes: [...baseNodes, newNode],
        nextPointers: step3Next,
        prevPointers: step3Prev,
        headId,
        tailId: newId,
        activeNodeId: newId,
        tempPointers: [{ name: 'tail', nodeId: newId, color: 'bg-rose-500' }],
        description: `Step 4: Update the global Tail pointer to the new node, fully incorporating it as the last element.`,
        codeLines: listType === 'circular' ? [8] : (listType === 'doubly' ? [7] : [6]),
        actionType: 'success'
      });
    }

    startSimulation(steps, 'Insert Tail');
  };

  const handleInsertAtIndex = () => {
    const val = parseInt(nodeValueInput, 10);
    const idx = parseInt(nodeIndexInput, 10);
    if (isNaN(val) || isNaN(idx) || idx < 0) return;

    const orderedIds = getOrderedNodeIds(nodes, nextPointers, headId);
    if (idx === 0) {
      handleInsertHead();
      return;
    }
    if (idx >= orderedIds.length) {
      handleInsertTail();
      return;
    }

    const newId = `node_${Date.now()}`;
    const newAddress = generateHexAddress();
    const newNode: ListNode = { id: newId, value: val, address: newAddress };
    addLog(`InsertAtIndex(${val}, index: ${idx}) initiated. Malloc() called. Address: ${newAddress}`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    // --- STEP 1: Allocate ---
    steps.push({
      nodes: [...baseNodes, newNode],
      nextPointers: { ...baseNext, [newId]: null },
      prevPointers: { ...basePrev, [newId]: null },
      headId,
      tailId,
      activeNodeId: newId,
      tempPointers: [{ name: 'newNode', nodeId: newId, color: 'bg-emerald-500' }],
      description: `Step 1: Dynamically allocate a new Node with value = ${val} at address ${newAddress}.`,
      codeLines: [0],
      actionType: 'create'
    });

    // --- STEP 2: Traversal Init ---
    steps.push({
      nodes: [...baseNodes, newNode],
      nextPointers: { ...baseNext, [newId]: null },
      prevPointers: { ...basePrev, [newId]: null },
      headId,
      tailId,
      activeNodeId: headId,
      tempPointers: [
        { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
        { name: 'temp', nodeId: headId, color: 'bg-amber-500' }
      ],
      description: `Step 2: Traversal needed. Initialize 'temp' pointer at Head.`,
      codeLines: listType === 'doubly' ? [5] : [5, 6],
      actionType: 'traverse'
    });

    // --- STEP 3: Traversing Loop ---
    let tempId = headId;
    for (let i = 0; i < idx - 1; i++) {
      tempId = baseNext[tempId!];
      steps.push({
        nodes: [...baseNodes, newNode],
        nextPointers: { ...baseNext, [newId]: null },
        prevPointers: { ...basePrev, [newId]: null },
        headId,
        tailId,
        activeNodeId: tempId,
        tempPointers: [
          { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
          { name: 'temp', nodeId: tempId, color: 'bg-amber-500' }
        ],
        description: `Step 3: Index is ${idx}. Loop index i = ${i}. Advance 'temp' pointer forward.`,
        codeLines: listType === 'doubly' ? [6, 7] : [7, 8],
        actionType: 'traverse'
      });
    }

    // Now 'tempId' is the node before the insertion point.
    const tempNextId = baseNext[tempId!];

    // --- STEP 4: Link newNode->next to temp->next ---
    const step4Next = { ...baseNext, [newId]: tempNextId };
    const step4Prev = { ...basePrev };

    steps.push({
      nodes: [...baseNodes, newNode],
      nextPointers: step4Next,
      prevPointers: step4Prev,
      headId,
      tailId,
      activeNodeId: newId,
      tempPointers: [
        { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
        { name: 'temp', nodeId: tempId, color: 'bg-amber-500' }
      ],
      description: `Step 4: Connect the new Node's 'next' pointer to temp->next (${nodes.find(n => n.id === tempNextId)?.value || 'NULL'}).`,
      codeLines: listType === 'doubly' ? [8, 9] : [9, 10],
      actionType: 'link'
    });

    // --- STEP 5: Link newNode->prev (Doubly Only) ---
    let step5Next = { ...step4Next };
    let step5Prev = { ...step4Prev };

    if (listType === 'doubly') {
      step5Prev[newId] = tempId;
      steps.push({
        nodes: [...baseNodes, newNode],
        nextPointers: step5Next,
        prevPointers: step5Prev,
        headId,
        tailId,
        activeNodeId: newId,
        tempPointers: [
          { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
          { name: 'temp', nodeId: tempId, color: 'bg-amber-500' }
        ],
        description: `Step 5 (Doubly): Connect the new Node's 'prev' pointer backward to the 'temp' node.`,
        codeLines: [10],
        actionType: 'link'
      });

      if (tempNextId) {
        step5Prev[tempNextId] = newId;
        steps.push({
          nodes: [...baseNodes, newNode],
          nextPointers: step5Next,
          prevPointers: step5Prev,
          headId,
          tailId,
          activeNodeId: tempNextId,
          tempPointers: [
            { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' },
            { name: 'temp', nodeId: tempId, color: 'bg-amber-500' }
          ],
          description: `Step 6 (Doubly): Update the succeeding node's ('temp->next') 'prev' pointer to point backward to our new node.`,
          codeLines: [11, 12],
          actionType: 'link'
        });
      }
    }

    // --- STEP 6: Link temp->next to newNode ---
    const finalNextPtrs = { ...step5Next, [tempId!]: newId };
    
    // Position newNode in nodes array dynamically for clean layout
    const newOrderedNodeIds: string[] = [];
    for (const id of orderedIds) {
      newOrderedNodeIds.push(id);
      if (id === tempId) {
        newOrderedNodeIds.push(newId);
      }
    }
    const finalNodes = newOrderedNodeIds.map(id => [...baseNodes, newNode].find(n => n.id === id)!).filter(Boolean);

    steps.push({
      nodes: finalNodes,
      nextPointers: finalNextPtrs,
      prevPointers: step5Prev,
      headId,
      tailId,
      activeNodeId: tempId,
      tempPointers: [
        { name: 'temp', nodeId: tempId, color: 'bg-amber-500' },
        { name: 'newNode', nodeId: newId, color: 'bg-emerald-500' }
      ],
      description: `Step 7: Update 'temp' node's 'next' pointer to refer to our new node. The list is now fully re-linked.`,
      codeLines: listType === 'circular' ? [10] : (listType === 'doubly' ? [13] : [11]),
      actionType: 'success'
    });

    startSimulation(steps, 'Insert At Index');
  };

  const handleDeleteHead = () => {
    if (!headId) return;
    
    const oldHeadNode = nodes.find(n => n.id === headId)!;
    addLog(`DeleteHead() initiated. Preparing to free() node at ${oldHeadNode.address}...`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    const secondNodeId = baseNext[headId];

    // --- STEP 1: Safeguard pointer ---
    steps.push({
      nodes: baseNodes,
      nextPointers: baseNext,
      prevPointers: basePrev,
      headId,
      tailId,
      activeNodeId: headId,
      tempPointers: [{ name: 'temp', nodeId: headId, color: 'bg-amber-500' }],
      description: `Step 1: Save the current Head node into a temporary 'temp' pointer to safeguard its memory for deletion.`,
      codeLines: [1],
      actionType: 'create'
    });

    // --- STEP 2: Advance Head ---
    let step2Next = { ...baseNext };
    let step2Prev = { ...basePrev };
    let finalTailId = tailId;

    if (headId === tailId) {
      // List has only 1 element
      steps.push({
        nodes: baseNodes,
        nextPointers: step2Next,
        prevPointers: step2Prev,
        headId: null,
        tailId: null,
        activeNodeId: null,
        tempPointers: [{ name: 'temp', nodeId: headId, color: 'bg-amber-500' }],
        description: `Step 2: Since there is only one element, set Head and Tail to NULL.`,
        codeLines: listType === 'circular' ? [3, 4] : [4, 5],
        actionType: 'link'
      });
    } else {
      // Circular list must update tail next
      if (listType === 'circular' && tailId) {
        step2Next[tailId] = secondNodeId;
      }
      if (listType === 'doubly' && secondNodeId) {
        step2Prev[secondNodeId] = null;
      }

      steps.push({
        nodes: baseNodes,
        nextPointers: step2Next,
        prevPointers: step2Prev,
        headId: secondNodeId,
        tailId,
        activeNodeId: secondNodeId,
        tempPointers: [
          { name: 'temp', nodeId: headId, color: 'bg-amber-500' },
          { name: 'head', nodeId: secondNodeId, color: 'bg-indigo-500' }
        ],
        description: `Step 2: Advance Head to point to the next node (${nodes.find(n => n.id === secondNodeId)?.value || 'NULL'}). Update back-pointers if necessary.`,
        codeLines: listType === 'circular' ? [5, 6] : (listType === 'doubly' ? [3, 4] : [2]),
        actionType: 'link'
      });
    }

    // --- STEP 3: Delete node ---
    const finalNodes = baseNodes.filter(n => n.id !== headId);
    const finalNext = { ...step2Next };
    delete finalNext[headId];
    const finalPrev = { ...step2Prev };
    delete finalPrev[headId];

    steps.push({
      nodes: finalNodes,
      nextPointers: finalNext,
      prevPointers: finalPrev,
      headId: headId === tailId ? null : secondNodeId,
      tailId: headId === tailId ? null : tailId,
      activeNodeId: null,
      tempPointers: [],
      description: `Step 3: Safely deallocate and release heap memory for the node stored in 'temp' (${oldHeadNode.value} at address ${oldHeadNode.address}).`,
      codeLines: listType === 'circular' ? [8] : (listType === 'doubly' ? [6] : [3]),
      actionType: 'delete'
    });

    startSimulation(steps, 'Delete Head');
  };

  const handleDeleteTail = () => {
    if (!headId) return;

    // Single node deletion is equivalent to deleting head
    if (headId === tailId) {
      handleDeleteHead();
      return;
    }

    const oldTailNode = nodes.find(n => n.id === tailId)!;
    addLog(`DeleteTail() initiated. Preparing to free() node at ${oldTailNode.address}...`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    // --- CASE A: DOUBLY LINKED LIST (O(1) tail deletion!) ---
    if (listType === 'doubly') {
      const secondToLastId = basePrev[tailId!];

      steps.push({
        nodes: baseNodes,
        nextPointers: baseNext,
        prevPointers: basePrev,
        headId,
        tailId,
        activeNodeId: tailId,
        tempPointers: [
          { name: 'tail', nodeId: tailId, color: 'bg-rose-500' },
          { name: 'temp', nodeId: tailId, color: 'bg-amber-500' }
        ],
        description: `Step 1 (Doubly): Select tail node via pointer instantly. Store it in a 'temp' reference.`,
        codeLines: [1, 2],
        actionType: 'create'
      });

      const step2Next = { ...baseNext, [secondToLastId!]: null };
      const step2Prev = { ...basePrev };

      steps.push({
        nodes: baseNodes,
        nextPointers: step2Next,
        prevPointers: step2Prev,
        headId,
        tailId: secondToLastId,
        activeNodeId: secondToLastId,
        tempPointers: [{ name: 'tail', nodeId: secondToLastId, color: 'bg-rose-500' }],
        description: `Step 2 (Doubly): Move Tail backward to 'tail->prev' (${nodes.find(n => n.id === secondToLastId)?.value}) and set its 'next' pointer to NULL.`,
        codeLines: [3, 4, 5],
        actionType: 'link'
      });

      const finalNodes = baseNodes.filter(n => n.id !== tailId);
      const finalNext = { ...step2Next };
      delete finalNext[tailId!];
      const finalPrev = { ...step2Prev };
      delete finalPrev[tailId!];

      steps.push({
        nodes: finalNodes,
        nextPointers: finalNext,
        prevPointers: finalPrev,
        headId,
        tailId: secondToLastId,
        activeNodeId: null,
        tempPointers: [],
        description: `Step 3 (Doubly): Free heap memory for old tail node (${oldTailNode.value} at address ${oldTailNode.address}). Complete in O(1) time!`,
        codeLines: [6],
        actionType: 'delete'
      });

      startSimulation(steps, 'Delete Tail');
      return;
    }

    // --- CASE B: SINGLY / CIRCULAR (O(N) traversal to find previous) ---
    steps.push({
      nodes: baseNodes,
      nextPointers: baseNext,
      prevPointers: basePrev,
      headId,
      tailId,
      activeNodeId: headId,
      tempPointers: [{ name: 'temp', nodeId: headId, color: 'bg-amber-500' }],
      description: `Step 1: O(N) Traversal required to find the node before tail. Initialize 'temp' pointer at Head.`,
      codeLines: listType === 'circular' ? [7] : [6, 7],
      actionType: 'traverse'
    });

    const orderedIds = getOrderedNodeIds(nodes, nextPointers, headId);
    const secondToLastId = orderedIds[orderedIds.length - 2];

    let tId = headId;
    while (tId && baseNext[tId] !== tailId) {
      tId = baseNext[tId];
      steps.push({
        nodes: baseNodes,
        nextPointers: baseNext,
        prevPointers: basePrev,
        headId,
        tailId,
        activeNodeId: tId,
        tempPointers: [{ name: 'temp', nodeId: tId, color: 'bg-amber-500' }],
        description: `Step 2: Advance 'temp' pointer forward, searching for node whose 'next' points to Tail.`,
        codeLines: listType === 'circular' ? [7, 8] : [7, 8],
        actionType: 'traverse'
      });
    }

    // Deallocate Tail memory
    const step3Next = { ...baseNext, [secondToLastId]: listType === 'circular' ? headId : null };
    const step3Nodes = baseNodes.filter(n => n.id !== tailId);
    delete step3Next[tailId!];

    steps.push({
      nodes: step3Nodes,
      nextPointers: step3Next,
      prevPointers: basePrev,
      headId,
      tailId: secondToLastId,
      activeNodeId: secondToLastId,
      tempPointers: [{ name: 'temp', nodeId: secondToLastId, color: 'bg-amber-500' }],
      description: `Step 3: Found previous node (${nodes.find(n => n.id === secondToLastId)?.value}). Deallocate old Tail and set temp->next to ${listType === 'circular' ? 'Head' : 'NULL'}.`,
      codeLines: listType === 'circular' ? [9, 10] : [9, 10],
      actionType: 'delete'
    });

    steps.push({
      nodes: step3Nodes,
      nextPointers: step3Next,
      prevPointers: basePrev,
      headId,
      tailId: secondToLastId,
      activeNodeId: secondToLastId,
      tempPointers: [{ name: 'tail', nodeId: secondToLastId, color: 'bg-rose-500' }],
      description: `Step 4: Update Tail pointer to point to 'temp', finishing the tail deletion.`,
      codeLines: listType === 'circular' ? [11] : [11],
      actionType: 'success'
    });

    startSimulation(steps, 'Delete Tail');
  };

  const handleDeleteAtIndex = () => {
    const idx = parseInt(nodeIndexInput, 10);
    const orderedIds = getOrderedNodeIds(nodes, nextPointers, headId);

    if (isNaN(idx) || idx < 0 || idx >= orderedIds.length) {
      alert("Invalid index for deletion.");
      return;
    }

    if (idx === 0) {
      handleDeleteHead();
      return;
    }
    if (idx === orderedIds.length - 1) {
      handleDeleteTail();
      return;
    }

    const targetNode = nodes.find(n => n.id === orderedIds[idx])!;
    addLog(`DeleteAtIndex(index: ${idx}) initiated. Preparing to free() node at ${targetNode.address}...`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    // --- STEP 1: Traverse to index-1 ---
    steps.push({
      nodes: baseNodes,
      nextPointers: baseNext,
      prevPointers: basePrev,
      headId,
      tailId,
      activeNodeId: headId,
      tempPointers: [{ name: 'prev', nodeId: headId, color: 'bg-amber-500' }],
      description: `Step 1: Traverse to find node preceding the target. Initialize 'prev' at Head.`,
      codeLines: [7],
      actionType: 'traverse'
    });

    let prevId = headId;
    for (let i = 0; i < idx - 1; i++) {
      prevId = baseNext[prevId!];
      steps.push({
        nodes: baseNodes,
        nextPointers: baseNext,
        prevPointers: basePrev,
        headId,
        tailId,
        activeNodeId: prevId,
        tempPointers: [{ name: 'prev', nodeId: prevId, color: 'bg-amber-500' }],
        description: `Step 2: Advance 'prev' pointer forward to index ${i + 1}.`,
        codeLines: [8, 9],
        actionType: 'traverse'
      });
    }

    const currId = baseNext[prevId!];
    const currNextId = baseNext[currId!];
    const deletedNode = nodes.find(n => n.id === currId)!;

    // Set curr temp pointer
    steps.push({
      nodes: baseNodes,
      nextPointers: baseNext,
      prevPointers: basePrev,
      headId,
      tailId,
      activeNodeId: currId,
      tempPointers: [
        { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
        { name: 'curr', nodeId: currId, color: 'bg-indigo-500' }
      ],
      description: `Step 3: Point 'curr' temp pointer to the target node to delete (${deletedNode.value} at address ${deletedNode.address}).`,
      codeLines: [10],
      actionType: 'create'
    });

    // --- STEP 4: Relink next pointers ---
    const step4Next = { ...baseNext, [prevId!]: currNextId };
    const step4Prev = { ...basePrev };

    steps.push({
      nodes: baseNodes,
      nextPointers: step4Next,
      prevPointers: step4Prev,
      headId,
      tailId,
      activeNodeId: prevId,
      tempPointers: [
        { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
        { name: 'curr', nodeId: currId, color: 'bg-indigo-500' }
      ],
      description: `Step 4: Bridge over 'curr' node! Link 'prev->next' to point directly to 'curr->next' (${nodes.find(n => n.id === currNextId)?.value || 'NULL'}).`,
      codeLines: [11],
      actionType: 'link'
    });

    // --- STEP 5: Relink prev pointers (Doubly Only) ---
    if (listType === 'doubly' && currNextId) {
      step4Prev[currNextId] = prevId;
      steps.push({
        nodes: baseNodes,
        nextPointers: step4Next,
        prevPointers: step4Prev,
        headId,
        tailId,
        activeNodeId: currNextId,
        tempPointers: [
          { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
          { name: 'curr', nodeId: currId, color: 'bg-indigo-500' }
        ],
        description: `Step 5 (Doubly): Connect 'curr->next''s previous pointer backward to 'prev' to sustain double linkages.`,
        codeLines: [12, 13],
        actionType: 'link'
      });
    }

    // --- STEP 6: Delete memory ---
    const finalNodes = baseNodes.filter(n => n.id !== currId);
    const finalNext = { ...step4Next };
    delete finalNext[currId!];
    const finalPrev = { ...step4Prev };
    delete finalPrev[currId!];

    steps.push({
      nodes: finalNodes,
      nextPointers: finalNext,
      prevPointers: finalPrev,
      headId,
      tailId,
      activeNodeId: null,
      tempPointers: [],
      description: `Step 6: Safely deallocate target node's heap memory (${deletedNode.value} at address ${deletedNode.address}).`,
      codeLines: listType === 'circular' ? [13] : (listType === 'doubly' ? [15] : [14]),
      actionType: 'delete'
    });

    startSimulation(steps, 'Delete At Index');
  };

  const handleSearchValue = () => {
    const val = parseInt(searchValueInput, 10);
    if (isNaN(val)) return;

    if (!headId) return;
    
    addLog(`Search(${val}) initiated. Traversing memory slots...`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const baseNext = { ...nextPointers };
    const basePrev = { ...prevPointers };

    // --- STEP 1: Init 'curr' ---
    steps.push({
      nodes: baseNodes,
      nextPointers: baseNext,
      prevPointers: basePrev,
      headId,
      tailId,
      activeNodeId: headId,
      tempPointers: [{ name: 'curr', nodeId: headId, color: 'bg-amber-500' }],
      description: `Step 1: Initialize 'curr' pointer at Head node (${nodes.find(n => n.id === headId)?.value}) to begin linear scan.`,
      codeLines: [0],
      actionType: 'traverse'
    });

    let currentId: string | null = headId;
    let found = false;
    const visited = new Set<string>();

    while (currentId && !visited.has(currentId)) {
      visited.add(currentId);
      const currentNode = nodes.find(n => n.id === currentId)!;

      // --- SUBSTEP A: Inspect current value ---
      steps.push({
        nodes: baseNodes,
        nextPointers: baseNext,
        prevPointers: basePrev,
        headId,
        tailId,
        activeNodeId: currentId,
        tempPointers: [{ name: 'curr', nodeId: currentId, color: 'bg-amber-500' }],
        description: `Step 2: Compare node value ${currentNode.value} with search target ${val}.`,
        codeLines: [2],
        actionType: 'traverse'
      });

      if (currentNode.value === val) {
        found = true;
        steps.push({
          nodes: baseNodes,
          nextPointers: baseNext,
          prevPointers: basePrev,
          headId,
          tailId,
          activeNodeId: currentId,
          tempPointers: [{ name: 'SUCCESS', nodeId: currentId, color: 'bg-emerald-500 font-bold' }],
          description: `SUCCESS: Match found! Value ${val} resides in memory address ${currentNode.address}.`,
          codeLines: [3],
          actionType: 'success'
        });
        break;
      }

      // --- SUBSTEP B: Advance to next ---
      const nextId = baseNext[currentId];
      currentId = nextId;

      if (listType === 'circular' && nextId === headId) {
        break; // Wrap around check for circular lists
      }

      if (currentId) {
        steps.push({
          nodes: baseNodes,
          nextPointers: baseNext,
          prevPointers: basePrev,
          headId,
          tailId,
          activeNodeId: currentId,
          tempPointers: [{ name: 'curr', nodeId: currentId, color: 'bg-amber-500' }],
          description: `Mismatch. Advance the 'curr' pointer to the next element: ${nodes.find(n => n.id === currentId)?.value || 'NULL'}.`,
          codeLines: [4],
          actionType: 'traverse'
        });
      }
    }

    if (!found) {
      steps.push({
        nodes: baseNodes,
        nextPointers: baseNext,
        prevPointers: basePrev,
        headId,
        tailId,
        activeNodeId: null,
        tempPointers: [],
        description: `Search Complete: Value ${val} was NOT found in the linked list.`,
        codeLines: listType === 'circular' ? [6] : [6],
        actionType: 'idle'
      });
    }

    startSimulation(steps, `Search: ${val}`);
  };

  const handleReverseList = () => {
    if (!headId || headId === tailId) return;
    
    addLog(`ReverseSequence() initiated. Swapping pointer references in-place...`, 'OPER');

    const steps: SimulationStep[] = [];
    const baseNodes = [...nodes];
    const orderedIds = getOrderedNodeIds(nodes, nextPointers, headId);

    // --- CASE A: SINGLY LINKED LIST REVERSAL ---
    if (listType === 'singly') {
      let prevId: string | null = null;
      let currId: string | null = headId;
      let nextId: string | null = null;

      const nextPointersProgress = { ...nextPointers };
      const prevPointersProgress = { ...prevPointers };

      // Step 1: Initialize
      steps.push({
        nodes: baseNodes,
        nextPointers: { ...nextPointersProgress },
        prevPointers: { ...prevPointersProgress },
        headId,
        tailId,
        activeNodeId: currId,
        tempPointers: [
          { name: 'prev', nodeId: null, color: 'bg-amber-500' },
          { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
          { name: 'next', nodeId: null, color: 'bg-emerald-500' }
        ],
        description: `Step 1: Initialize traversal helper references: 'prev' = NULL, 'curr' = Head, 'next' = NULL.`,
        codeLines: [0, 1, 2],
        actionType: 'create'
      });

      while (currId) {
        nextId = nextPointersProgress[currId];
        const currNodeVal = nodes.find(n => n.id === currId)?.value;

        // Step A: next = curr->next
        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: { ...prevPointersProgress },
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'next', nodeId: nextId, color: 'bg-emerald-500' }
          ],
          description: `Step 2a: Store successor node in 'next' reference to preserve access (${nodes.find(n => n.id === nextId)?.value || 'NULL'}).`,
          codeLines: [5],
          actionType: 'traverse'
        });

        // Step B: curr->next = prev (Reverse link!)
        nextPointersProgress[currId] = prevId;
        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: { ...prevPointersProgress },
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'next', nodeId: nextId, color: 'bg-emerald-500' }
          ],
          description: `Step 2b: REVERSE THE POINTER! Change curr->next to point back to 'prev' (${nodes.find(n => n.id === prevId)?.value || 'NULL'}).`,
          codeLines: [6],
          actionType: 'link'
        });

        // Step C: prev = curr
        prevId = currId;
        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: { ...prevPointersProgress },
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'next', nodeId: nextId, color: 'bg-emerald-500' }
          ],
          description: `Step 2c: Advance 'prev' pointer forward to 'curr' (${currNodeVal}).`,
          codeLines: [7],
          actionType: 'traverse'
        });

        // Step D: curr = next
        currId = nextId;
        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: { ...prevPointersProgress },
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'next', nodeId: nextId, color: 'bg-emerald-500' }
          ],
          description: `Step 2d: Advance 'curr' pointer forward to 'next' (${nodes.find(n => n.id === currId)?.value || 'NULL'}).`,
          codeLines: [8],
          actionType: 'traverse'
        });
      }

      // Reorder nodes state array for layout
      const reversedNodes = [...orderedIds].reverse().map(id => nodes.find(n => n.id === id)!);

      // Step 3: Update head & tail pointers
      steps.push({
        nodes: reversedNodes,
        nextPointers: { ...nextPointersProgress },
        prevPointers: { ...prevPointersProgress },
        headId: prevId,
        tailId: headId,
        activeNodeId: prevId,
        tempPointers: [],
        description: `Step 3: Traversal complete. Swap main pointers: Head is now set to 'prev' (${nodes.find(n => n.id === prevId)?.value}) and Tail is set to old Head. Reversal success!`,
        codeLines: [10],
        actionType: 'success'
      });

      startSimulation(steps, 'Reverse Singly');
    }

    // --- CASE B: DOUBLY LINKED LIST REVERSAL ---
    else if (listType === 'doubly') {
      let currId: string | null = headId;
      let tempId: string | null = null;

      const nextPointersProgress = { ...nextPointers };
      const prevPointersProgress = { ...prevPointers };

      // Step 1: Init
      steps.push({
        nodes: baseNodes,
        nextPointers: { ...nextPointersProgress },
        prevPointers: { ...prevPointersProgress },
        headId,
        tailId,
        activeNodeId: currId,
        tempPointers: [
          { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
          { name: 'temp', nodeId: null, color: 'bg-amber-500' }
        ],
        description: `Step 1 (Doubly): Initialize curr = Head, and a helper 'temp' as NULL. Each node's next and prev pointers will be swapped.`,
        codeLines: [0, 1, 2],
        actionType: 'create'
      });

      while (currId) {
        const nodeVal = nodes.find(n => n.id === currId)?.value;
        const origNext = nextPointersProgress[currId];
        const origPrev = prevPointersProgress[currId];

        // Swap links
        tempId = origPrev;
        prevPointersProgress[currId] = origNext;
        nextPointersProgress[currId] = tempId;

        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: { ...prevPointersProgress },
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'temp', nodeId: tempId, color: 'bg-amber-500' }
          ],
          description: `Step 2: SWAP next and prev for Node ${nodeVal}. 'prev' becomes ${nodes.find(n => n.id === origNext)?.value || 'NULL'}, 'next' becomes ${nodes.find(n => n.id === tempId)?.value || 'NULL'}.`,
          codeLines: [4, 5, 6],
          actionType: 'link'
        });

        // Since prev was swapped to origNext, move forward by visiting prevPointersProgress[currId]!
        currId = origNext;
        if (currId) {
          steps.push({
            nodes: baseNodes,
            nextPointers: { ...nextPointersProgress },
            prevPointers: { ...prevPointersProgress },
            headId,
            tailId,
            activeNodeId: currId,
            tempPointers: [
              { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
              { name: 'temp', nodeId: tempId, color: 'bg-amber-500' }
            ],
            description: `Advance 'curr' pointer using the old 'next' link (now stored in curr->prev).`,
            codeLines: [7],
            actionType: 'traverse'
          });
        }
      }

      // Reorder nodes array for clean render
      const reversedNodes = [...orderedIds].reverse().map(id => nodes.find(n => n.id === id)!);
      const newHeadId = tempId ? prevPointersProgress[tempId] : headId; // Wait, temp->prev contains the new Head node

      steps.push({
        nodes: reversedNodes,
        nextPointers: { ...nextPointersProgress },
        prevPointers: { ...prevPointersProgress },
        headId: tailId, // For doubly, old tail becomes head
        tailId: headId, // old head becomes tail
        activeNodeId: tailId,
        tempPointers: [],
        description: `Step 3 (Doubly): Swap complete. Set Head to old Tail (${nodes.find(n => n.id === tailId)?.value}) and Tail to old Head.`,
        codeLines: [9, 10],
        actionType: 'success'
      });

      startSimulation(steps, 'Reverse Doubly');
    }

    // --- CASE C: CIRCULAR REVERSAL ---
    else if (listType === 'circular') {
      let prevId: string | null = tailId;
      let currId: string | null = headId;
      let nextId: string | null = null;

      const nextPointersProgress = { ...nextPointers };

      steps.push({
        nodes: baseNodes,
        nextPointers: { ...nextPointersProgress },
        prevPointers: {},
        headId,
        tailId,
        activeNodeId: currId,
        tempPointers: [
          { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
          { name: 'curr', nodeId: currId, color: 'bg-indigo-500' }
        ],
        description: `Step 1 (Circular): Set 'prev' to Tail (${nodes.find(n => n.id === tailId)?.value}) and 'curr' to Head (${nodes.find(n => n.id === headId)?.value}).`,
        codeLines: [1, 2, 3, 4],
        actionType: 'create'
      });

      do {
        nextId = nextPointersProgress[currId!];
        
        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: {},
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'next', nodeId: nextId, color: 'bg-emerald-500' }
          ],
          description: `Step 2a: Store succeeding node in 'next' pointer (${nodes.find(n => n.id === nextId)?.value}).`,
          codeLines: [6],
          actionType: 'traverse'
        });

        nextPointersProgress[currId!] = prevId;

        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: {},
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' },
            { name: 'next', nodeId: nextId, color: 'bg-emerald-500' }
          ],
          description: `Step 2b: Reverse the link! Connect curr->next back to 'prev' (${nodes.find(n => n.id === prevId)?.value}).`,
          codeLines: [7],
          actionType: 'link'
        });

        prevId = currId;
        currId = nextId;

        steps.push({
          nodes: baseNodes,
          nextPointers: { ...nextPointersProgress },
          prevPointers: {},
          headId,
          tailId,
          activeNodeId: currId,
          tempPointers: [
            { name: 'prev', nodeId: prevId, color: 'bg-amber-500' },
            { name: 'curr', nodeId: currId, color: 'bg-indigo-500' }
          ],
          description: `Step 2c: Advance 'prev' and 'curr' pointers.`,
          codeLines: [8, 9],
          actionType: 'traverse'
        });

      } while (currId !== headId);

      const reversedNodes = [...orderedIds].reverse().map(id => nodes.find(n => n.id === id)!);

      steps.push({
        nodes: reversedNodes,
        nextPointers: { ...nextPointersProgress },
        prevPointers: {},
        headId: tailId,
        tailId: headId,
        activeNodeId: tailId,
        tempPointers: [],
        description: `Step 3 (Circular): Traversal wrapped fully. Complete reverse: Swap Head to old Tail (${nodes.find(n => n.id === tailId)?.value}) and Tail to old Head.`,
        codeLines: [11, 12],
        actionType: 'success'
      });

      startSimulation(steps, 'Reverse Circular');
    }
  };

  // --- LAB TASKS SYSTEM ---
  const activeTask = LAB_EXERCISES.find(e => e.id === activeExerciseId)!;

  const handleResetTask = () => {
    stopSimulation();
    const taskNodes = activeTask.initialNodes.map((val, idx) => ({
      id: `task_n${idx}_${Date.now()}`,
      value: val,
      address: generateHexAddress()
    }));

    const nextMap: Record<string, string | null> = {};
    const prevMap: Record<string, string | null> = {};

    for (let i = 0; i < taskNodes.length; i++) {
      const nid = taskNodes[i].id;
      nextMap[nid] = i < taskNodes.length - 1 ? taskNodes[i + 1].id : (listType === 'circular' ? taskNodes[0].id : null);
      prevMap[nid] = i > 0 ? taskNodes[i - 1].id : null;
    }

    setNodes(taskNodes);
    setNextPointers(nextMap);
    setPrevPointers(prevMap);
    setHeadId(taskNodes[0]?.id || null);
    setTailId(taskNodes[taskNodes.length - 1]?.id || null);
    setExercisePassed(false);
  };

  const handleVerifyExercise = () => {
    const currentValues = getOrderedNodes().map(n => n.value);
    const targetValues = activeTask.targetNodes;

    if (JSON.stringify(currentValues) === JSON.stringify(targetValues)) {
      setExercisePassed(true);
    } else {
      alert(`Mismatch! Your current linked list values are [${currentValues.join(', ')}], but the lab goal requires [${targetValues.join(', ')}]. Read the hint and perform operations accordingly.`);
    }
  };

  // --- QUIZ GAME SYSTEM ---
  const activeQuizQuestion = QUIZ_QUESTIONS[quizIndex];

  const handleQuizAnswerSubmit = (optionIndex: number) => {
    if (quizAnswered) return;
    setQuizSelectedOption(optionIndex);
    setQuizAnswered(true);
    if (optionIndex === activeQuizQuestion.correctAnswer) {
      setQuizScore(prev => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    if (quizIndex < QUIZ_QUESTIONS.length - 1) {
      setQuizIndex(prev => prev + 1);
    } else {
      setQuizCompleted(true);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setQuizSelectedOption(null);
    setQuizAnswered(false);
    setQuizScore(0);
    setQuizCompleted(false);
  };

  // --- DYNAMIC RENDERING VARIABLES ---
  const activeStep: SimulationStep | null = currentStepIndex >= 0 ? simulationSteps[currentStepIndex] : null;
  const currentRenderNodes = activeStep ? activeStep.nodes : nodes;
  const currentRenderNext = activeStep ? activeStep.nextPointers : nextPointers;
  const currentRenderPrev = activeStep ? activeStep.prevPointers : prevPointers;
  const currentRenderHead = activeStep ? activeStep.headId : headId;
  const currentRenderTail = activeStep ? activeStep.tailId : tailId;

  const currentOrderedIds = getOrderedNodeIds(currentRenderNodes, currentRenderNext, currentRenderHead);
  const currentOrderedNodes = currentOrderedIds.map(id => currentRenderNodes.find(n => n.id === id)!).filter(Boolean);

  // Find "Heap Orphan Nodes" - nodes that exist in nodes list but are not linked into the main chain starting from Head
  const orphanNodes = currentRenderNodes.filter(node => !currentOrderedIds.includes(node.id));

  // Determine current pseudocode
  let currentPseudocodeKey = 'insertHead';
  if (activeOperationName.includes('Insert Head')) currentPseudocodeKey = 'insertHead';
  else if (activeOperationName.includes('Insert Tail')) currentPseudocodeKey = 'insertTail';
  else if (activeOperationName.includes('Index') && activeOperationName.includes('Insert')) currentPseudocodeKey = 'insertIndex';
  else if (activeOperationName.includes('Delete Head')) currentPseudocodeKey = 'deleteHead';
  else if (activeOperationName.includes('Delete Tail')) currentPseudocodeKey = 'deleteTail';
  else if (activeOperationName.includes('Index') && activeOperationName.includes('Delete')) currentPseudocodeKey = 'deleteIndex';
  else if (activeOperationName.includes('Search')) currentPseudocodeKey = 'search';
  else if (activeOperationName.includes('Reverse')) currentPseudocodeKey = 'reverse';

  const activePseudocode = PSEUDOCODE[listType][currentPseudocodeKey] || PSEUDOCODE.singly.insertHead;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased flex flex-col selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* HEADER BAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-4 flex flex-col md:flex-row items-center justify-between shadow-sm">
        <div className="flex items-center space-x-3 mb-4 md:mb-0">
          <div className="bg-indigo-600 text-white p-2.5 rounded-xl shadow-md flex items-center justify-center">
            <Binary className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-xl text-slate-900 tracking-tight flex items-center gap-2">
              Linked List Simulator
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-medium border border-indigo-100 uppercase tracking-wider">
                DS Lab Companion
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium">Interactive visual sandboxing, step operations, and real-time pointers tracing.</p>
          </div>
        </div>

        {/* TOP LEVEL NAVIGATION TABS */}
        <div className="flex space-x-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('simulator')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'simulator' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
          >
            🛠️ Interactive Simulator
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'tasks' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
          >
            📝 Lab Notebook Tasks
          </button>
          <button
            onClick={() => setActiveTab('complexity')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'complexity' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
          >
            📊 Complexity & Memory
          </button>
          <button
            onClick={() => setActiveTab('quiz')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'quiz' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
          >
            🎓 Educational Quiz
          </button>
        </div>
      </header>

      {/* SUB-HEADER TYPE CONTROLLER (ONLY RELEVANT FOR MAIN VIEWS) */}
      {activeTab !== 'quiz' && (
        <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center space-x-3">
            <span className="font-semibold text-slate-700 text-xs uppercase tracking-wider">Structure Variant:</span>
            <div className="flex space-x-1">
              {(['singly', 'doubly', 'circular'] as ListType[]).map((type) => (
                <button
                  key={type}
                  disabled={isPlaying}
                  onClick={() => {
                    setListType(type);
                    setActiveTab('simulator'); // redirect to active sim
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all capitalize border ${
                    listType === type
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  } ${isPlaying ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {type === 'singly' ? 'Singly Linked' : type === 'doubly' ? 'Doubly Linked' : 'Circular Singly'}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 font-mono">
            {listType === 'singly' && '💡 Singly List: Linear node links with single directional pointers.'}
            {listType === 'doubly' && '💡 Doubly List: Bidirectional nodes containing previous & next memory slots.'}
            {listType === 'circular' && '💡 Circular List: Closed loop list where Tail next returns back to Head.'}
          </div>
        </div>
      )}

      {/* MAIN TWO-COLUMN LAB WORKSPACE */}
      <main className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
        
        {/* LEFT COMPONENT: SIMULATOR CANVAS AND CONTROLS (8 COLS) */}
        <div className="lg:col-span-8 flex flex-col space-y-6">

          {/* SIMULATOR BOARD / NODE CANVAS */}
          <div className="bg-slate-900 rounded-2xl p-6 shadow-xl border border-slate-800 relative overflow-hidden flex flex-col justify-between min-h-[440px]">
            {/* Ambient tech styling background */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.08),transparent_50%)] pointer-events-none" />
            <div className="absolute top-4 right-4 text-[10px] text-slate-500 font-mono flex items-center gap-1.5 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
              HEAP MEMORY ALLOCATOR ONLINE
            </div>

            {/* Canvas Header */}
            <div className="z-10 mb-6">
              <h3 className="text-xs font-bold text-indigo-400 tracking-wider uppercase font-mono">Visual Heap Segment</h3>
              <p className="text-[11px] text-slate-400 font-medium">Nodes represent dynamically allocated heap structures. Lines represent memory pointer links.</p>
            </div>

            {/* DYNAMIC NODES PRESENTATION SPACE */}
            <div className="flex-grow flex flex-col justify-center items-center py-8 z-10 w-full overflow-x-auto">
              
              {currentOrderedNodes.length === 0 && orphanNodes.length === 0 ? (
                <div className="text-center py-12">
                  <Layers className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium text-sm">Linked List is Empty</p>
                  <p className="text-slate-500 text-xs mt-1">Initialize elements using the control panel below.</p>
                </div>
              ) : (
                <div className="flex flex-col space-y-12 items-center min-w-full">
                  
                  {/* MAIN CONNECTED CHAIN TRACK */}
                  <div className="flex items-center space-x-1 md:space-x-4 px-4 py-6 relative">
                    
                    {currentOrderedNodes.map((node, idx) => {
                      const isHead = node.id === currentRenderHead;
                      const isTail = node.id === currentRenderTail;
                      const isActive = activeStep?.activeNodeId === node.id;
                      
                      // Check for custom active pointers resting on this node
                      const activePointersOnNode = activeStep 
                        ? activeStep.tempPointers.filter(p => p.nodeId === node.id)
                        : [];

                      return (
                        <React.Fragment key={node.id}>
                          {/* NODE STRUCTURE CONTAINER */}
                          <motion.div
                            layoutId={`node-container-${node.id}`}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            className="relative flex flex-col items-center"
                          >
                            {/* ACTIVE REGISTER POINTER TAGS BAR ABOVE NODE */}
                            <div className="h-10 flex flex-col justify-end space-y-1 items-center mb-1 absolute -top-11">
                              {/* Standard system pointers HEAD / TAIL */}
                              <div className="flex gap-1">
                                {isHead && (
                                  <span className="bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shadow font-mono">
                                    Head
                                  </span>
                                )}
                                {isTail && (
                                  <span className="bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shadow font-mono">
                                    Tail
                                  </span>
                                )}
                              </div>

                              {/* Active Step temporary indicators (curr, prev, temp) */}
                              <div className="flex gap-1 max-w-[120px] overflow-visible">
                                {activePointersOnNode.map((ptr, pidx) => (
                                  <motion.span
                                    initial={{ y: -5, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    key={pidx}
                                    className={`${ptr.color} text-slate-900 text-[10px] font-bold px-1.5 py-0.5 rounded shadow font-mono flex items-center gap-0.5 uppercase`}
                                  >
                                    {ptr.name}
                                  </motion.span>
                                ))}
                              </div>
                            </div>

                            {/* THE GRAPHICAL NODE ELEMENT */}
                            <div 
                              className={`w-28 md:w-32 bg-slate-800 border-2 rounded-xl flex flex-col shadow-lg overflow-hidden transition-all duration-300 ${
                                isActive 
                                  ? 'border-indigo-400 ring-2 ring-indigo-400/30 shadow-indigo-500/20 scale-105' 
                                  : 'border-slate-700 hover:border-slate-500'
                              }`}
                            >
                              {/* Node Address (Lab Specific) */}
                              <div className="bg-slate-950 px-2 py-1 border-b border-slate-700/50 flex justify-between items-center">
                                <span className="text-[9px] font-mono text-slate-500">Addr:</span>
                                <span className="text-[10px] font-mono text-emerald-400 font-semibold">{node.address}</span>
                              </div>

                              {/* Node Internal Blocks (Data + Next/Prev Ports) */}
                              <div className="flex-grow flex text-slate-200">
                                {/* PREV Pointer Box (Only for Doubly Linked) */}
                                {listType === 'doubly' && (
                                  <div className="w-1/4 border-r border-slate-700 bg-slate-850 p-1 flex flex-col items-center justify-center">
                                    <span className="text-[8px] font-mono text-slate-500 block">prev</span>
                                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-500/80 border border-indigo-300 flex items-center justify-center">
                                      <div className="w-1 h-1 rounded-full bg-white" />
                                    </div>
                                    <span className="text-[8px] font-mono text-slate-400 mt-0.5 max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
                                      {idx > 0 ? currentOrderedNodes[idx - 1].address : 'NULL'}
                                    </span>
                                  </div>
                                )}

                                {/* Data Payload Block */}
                                <div className={`flex-grow p-3 flex flex-col items-center justify-center bg-slate-800/90 ${listType === 'doubly' ? 'w-2/4' : 'w-3/4'}`}>
                                  <span className="text-[8px] text-indigo-400 uppercase tracking-widest font-mono">data</span>
                                  <span className="text-lg md:text-xl font-bold font-mono text-white leading-none">{node.value}</span>
                                </div>

                                {/* NEXT Pointer Box */}
                                <div className="w-1/4 border-l border-slate-700 bg-slate-850 p-1 flex flex-col items-center justify-center">
                                  <span className="text-[8px] font-mono text-slate-500 block">next</span>
                                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 border border-emerald-300 flex items-center justify-center">
                                    <div className="w-1 h-1 rounded-full bg-white" />
                                  </div>
                                  <span className="text-[8px] font-mono text-slate-400 mt-0.5 max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
                                    {isTail 
                                      ? (listType === 'circular' ? currentRenderHead && currentRenderNodes.find(n => n.id === currentRenderHead)?.address : 'NULL')
                                      : (currentRenderNext[node.id] ? currentRenderNodes.find(n => n.id === currentRenderNext[node.id])?.address : 'NULL')
                                    }
                                  </span>
                                </div>
                              </div>
                            </div>
                          </motion.div>

                          {/* INLINE LINK ARROW (Don't draw after the last node unless it's circular) */}
                          {idx < currentOrderedNodes.length - 1 && (
                            <div className="flex flex-col items-center justify-center min-w-8">
                              <div className="relative flex items-center">
                                {/* Next Arrow Line */}
                                <div className={`h-1.5 w-8 md:w-12 bg-slate-700 transition-colors duration-300 relative ${
                                  isActive && activeStep?.actionType === 'traverse' ? 'bg-indigo-500' : ''
                                }`}>
                                  {/* Dynamic Traversal Flow Animation */}
                                  {isActive && activeStep?.actionType === 'traverse' && (
                                    <motion.div 
                                      initial={{ left: 0 }}
                                      animate={{ left: '100%' }}
                                      transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                                      className="absolute top-0 bottom-0 w-2.5 bg-indigo-300 shadow-md shadow-indigo-400"
                                    />
                                  )}
                                </div>
                                {/* Arrowhead */}
                                <ArrowRight className={`w-4 h-4 -ml-2 text-slate-500 relative z-10 transition-colors ${
                                  isActive && activeStep?.actionType === 'traverse' ? 'text-indigo-400' : 'text-slate-500'
                                }`} />
                              </div>

                              {/* Backprev Arrow (Only for Doubly) */}
                              {listType === 'doubly' && (
                                <div className="relative flex items-center mt-2">
                                  <motion.div className="flex items-center">
                                    <div className="w-4 h-4 -mr-2 text-slate-500 relative z-10 rotate-180" />
                                    <div className="h-1 w-8 md:w-12 bg-slate-600/70" />
                                  </motion.div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Trailing Null Pointer Visual indicator for non-circular Singly/Doubly lists */}
                          {idx === currentOrderedNodes.length - 1 && listType !== 'circular' && (
                            <div className="flex items-center pl-2">
                              <div className="h-0.5 w-6 bg-slate-700" />
                              <div className="bg-slate-800 text-slate-400 border border-slate-700 px-2 py-1 rounded font-mono text-[9px] shadow-md">
                                Ø NULL
                              </div>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* CIRCULAR LIST POINTER ARC BACK */}
                  {listType === 'circular' && currentOrderedNodes.length > 0 && (
                    <div className="w-full max-w-lg px-8 flex flex-col items-center">
                      <div className="w-full border-t-2 border-r-2 border-l-2 border-dashed border-rose-500/55 rounded-t-3xl h-8 flex items-center justify-center -mt-6">
                        <span className="bg-slate-900 border border-rose-500/40 text-rose-400 text-[10px] font-mono px-3 py-1 rounded-full flex items-center gap-1">
                          Tail Next link wraps back to Head Address ({currentRenderNodes.find(n => n.id === currentRenderHead)?.address})
                        </span>
                      </div>
                    </div>
                  )}

                  {/* ORPHAN / HEAP DETACHED NEWLY ALLOCATED NODES BLOCK */}
                  {orphanNodes.length > 0 && (
                    <div className="bg-slate-950/70 border border-dashed border-emerald-500/30 rounded-xl p-5 w-full max-w-md flex flex-col items-center">
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold mb-3 flex items-center gap-1">
                        <Cpu className="w-3.5 h-3.5" />
                        HEAP REGISTER: DETACHED ACTIVE ALLOCATION
                      </span>
                      <div className="flex flex-wrap gap-4 justify-center">
                        {orphanNodes.map(node => {
                          const isActive = activeStep?.activeNodeId === node.id;
                          const activePointersOnNode = activeStep 
                            ? activeStep.tempPointers.filter(p => p.nodeId === node.id)
                            : [];

                          return (
                            <motion.div
                              layoutId={`node-container-${node.id}`}
                              key={node.id}
                              className="relative flex flex-col items-center"
                            >
                              <div className="h-6 flex items-center justify-center mb-1 absolute -top-7">
                                {activePointersOnNode.map((ptr, pidx) => (
                                  <span key={pidx} className={`${ptr.color} text-slate-900 text-[9px] font-bold px-1.5 py-0.5 rounded shadow font-mono`}>
                                    {ptr.name}
                                  </span>
                                ))}
                              </div>
                              <div className={`w-28 bg-emerald-950/60 border-2 border-emerald-500/60 rounded-lg flex flex-col overflow-hidden shadow-emerald-500/10 shadow-lg ${isActive ? 'scale-105 ring-2 ring-emerald-400' : ''}`}>
                                <div className="bg-emerald-900/40 px-2 py-0.5 border-b border-emerald-700/50 flex justify-between">
                                  <span className="text-[8px] font-mono text-emerald-300">Addr:</span>
                                  <span className="text-[9px] font-mono text-emerald-400 font-semibold">{node.address}</span>
                                </div>
                                <div className="flex">
                                  <div className="flex-grow p-2.5 flex flex-col items-center justify-center">
                                    <span className="text-[8px] text-emerald-300 uppercase tracking-widest font-mono">data</span>
                                    <span className="text-base font-bold font-mono text-white">{node.value}</span>
                                  </div>
                                  <div className="w-1/4 border-l border-emerald-800/40 bg-emerald-900/10 p-1 flex flex-col items-center justify-center">
                                    <span className="text-[6px] font-mono text-emerald-400 block">next</span>
                                    <div className="w-2 h-2 rounded-full bg-slate-600 border border-slate-500" />
                                    <span className="text-[7px] font-mono text-slate-400 mt-0.5">Ø</span>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>

            {/* LOWER FOOTER STATS: HEAD AND TAIL INFO */}
            <div className="border-t border-slate-800 pt-4 flex flex-wrap justify-between gap-3 text-xs text-slate-400 font-mono z-10">
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500">HEAD ADDRESS REGISTER:</span>
                <span className="text-indigo-400 font-bold bg-indigo-950 border border-indigo-900 px-2 py-0.5 rounded">
                  {currentRenderHead ? currentRenderNodes.find(n => n.id === currentRenderHead)?.address || 'NULL' : 'NULL'}
                </span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500">TAIL ADDRESS REGISTER:</span>
                <span className="text-rose-400 font-bold bg-rose-950 border border-rose-900 px-2 py-0.5 rounded">
                  {currentRenderTail ? currentRenderNodes.find(n => n.id === currentRenderTail)?.address || 'NULL' : 'NULL'}
                </span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500">TOTAL NODES IN HEAP:</span>
                <span className="text-slate-300 font-bold bg-slate-800 px-2 py-0.5 rounded">
                  {currentRenderNodes.length}
                </span>
              </div>
            </div>
          </div>

          {/* DYNAMIC ACTIVE SIMULATION CONTROL BAR */}
          {isPlaying || currentStepIndex >= 0 ? (
            <div className="bg-white rounded-2xl p-5 shadow-md border border-indigo-100 flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
              
              <div className="flex items-center space-x-3.5 w-full md:w-auto">
                <div className="bg-amber-100 text-amber-700 p-2.5 rounded-xl flex items-center justify-center animate-pulse">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono text-amber-700">Simulating: {activeOperationName}</h4>
                  <p className="text-[11px] text-slate-500 font-medium">Step {currentStepIndex + 1} of {simulationSteps.length}</p>
                </div>
              </div>

              {/* TIMELINE SLIDER CONTROL */}
              <div className="w-full md:w-64 px-2">
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
                  <span>Start</span>
                  <span>Timeline Progress</span>
                  <span>End</span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max={simulationSteps.length - 1}
                  value={currentStepIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentStepIndex(parseInt(e.target.value, 10));
                  }}
                  className="w-full accent-indigo-600 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* RUNTIME PLAYER CONTROLS */}
              <div className="flex items-center space-x-1 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                <button
                  onClick={handleStepBackward}
                  disabled={currentStepIndex === 0}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg disabled:opacity-40"
                  title="Step Backward"
                >
                  <SkipBack className="w-4.5 h-4.5" />
                </button>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="p-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl shadow shadow-indigo-600/20"
                  title={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5" />}
                </button>
                <button
                  onClick={handleStepForward}
                  disabled={currentStepIndex === simulationSteps.length - 1}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg disabled:opacity-40"
                  title="Step Forward"
                >
                  <SkipForward className="w-4.5 h-4.5" />
                </button>
                <button
                  onClick={handleSkipToFinish}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg"
                  title="Skip to End"
                >
                  <Check className="w-4.5 h-4.5" />
                </button>
                <button
                  onClick={stopSimulation}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg"
                  title="Cancel Operation"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* SPEED CONFIG SELECT */}
              <div className="flex items-center space-x-1 text-xs">
                <span className="text-slate-400 font-mono">Speed:</span>
                <select
                  value={playbackSpeed}
                  onChange={(e) => setPlaybackSpeed(parseInt(e.target.value, 10))}
                  className="bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold text-slate-700"
                >
                  <option value={3000}>0.5x Slow</option>
                  <option value={1500}>1.0x Normal</option>
                  <option value={700}>2.0x Fast</option>
                </select>
              </div>

            </div>
          ) : null}

          {/* ACTIVE SIMULATION NATURAL TEXT EXPLANATION BOX */}
          {activeStep && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4.5 shadow-sm text-slate-800 text-xs md:text-sm animate-in slide-in-from-top-1 duration-200">
              <div className="flex items-start gap-2.5">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold text-amber-900 tracking-wide font-mono uppercase text-xs">Laboratory Visual Step Logs</h5>
                  <p className="text-amber-800 leading-relaxed mt-1 font-medium">{activeStep.description}</p>
                </div>
              </div>
            </div>
          )}

          {/* COMPACT INTERACTIVE SIMULATOR LAB OPERATIONS PANEL */}
          <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-200">
            <h3 className="font-bold text-slate-900 text-sm tracking-tight mb-4 flex items-center gap-2">
              <span className="bg-indigo-50 text-indigo-700 p-1.5 rounded-lg inline-block">🛠️</span>
              Laboratory Command Terminal
            </h3>

            {/* GRID LAYOUT FOR CORE SIMULATOR CONTROLS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* INSERT OPERATION SUB-BOX */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2.5 font-mono">1. Node Insertions</span>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex-1">
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Payload value (int):</label>
                      <input
                        type="number"
                        disabled={isPlaying}
                        value={nodeValueInput}
                        onChange={(e) => setNodeValueInput(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 text-slate-900"
                        placeholder="e.g. 15"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Target index (pos):</label>
                      <input
                        type="number"
                        disabled={isPlaying}
                        value={nodeIndexInput}
                        onChange={(e) => setNodeIndexInput(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 text-slate-900"
                        placeholder="e.g. 2"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  <button
                    onClick={handleInsertHead}
                    disabled={isPlaying}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold py-2 px-1 text-[10px] rounded-lg shadow-sm flex items-center justify-center gap-1 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> At Head
                  </button>
                  <button
                    onClick={handleInsertTail}
                    disabled={isPlaying}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold py-2 px-1 text-[10px] rounded-lg shadow-sm flex items-center justify-center gap-1 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> At Tail
                  </button>
                  <button
                    onClick={handleInsertAtIndex}
                    disabled={isPlaying}
                    className="bg-white border border-indigo-200 hover:bg-indigo-50 text-indigo-700 font-semibold py-2 px-1 text-[10px] rounded-lg shadow-sm flex items-center justify-center gap-1 transition-all disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" /> At Index
                  </button>
                </div>
              </div>

              {/* DELETE OPERATION SUB-BOX */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2.5 font-mono">2. Node Deletions</span>
                  <div className="text-[11px] text-slate-500 font-medium mb-3">
                    Choose head/tail deletions or input an index (using target index field) to delete in the middle of the list.
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={handleDeleteHead}
                    disabled={isPlaying || currentOrderedNodes.length === 0}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold py-2.5 px-1 text-[10px] rounded-lg flex items-center justify-center gap-1 border border-rose-200 transition-all disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> From Head
                  </button>
                  <button
                    onClick={handleDeleteTail}
                    disabled={isPlaying || currentOrderedNodes.length === 0}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold py-2.5 px-1 text-[10px] rounded-lg flex items-center justify-center gap-1 border border-rose-200 transition-all disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> From Tail
                  </button>
                  <button
                    onClick={handleDeleteAtIndex}
                    disabled={isPlaying || currentOrderedNodes.length === 0}
                    className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold py-2.5 px-1 text-[10px] rounded-lg flex items-center justify-center gap-1 transition-all disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> At Index
                  </button>
                </div>
              </div>

              {/* SPECIAL SCAN CORES (SEARCH AND REVERSE) */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Search query box */}
                <div className="flex items-center gap-2">
                  <div className="flex-grow">
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">Search payload value:</label>
                    <div className="relative">
                      <input
                        type="number"
                        disabled={isPlaying}
                        value={searchValueInput}
                        onChange={(e) => setSearchValueInput(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-bold text-slate-900"
                        placeholder="e.g. 30"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                  <button
                    onClick={handleSearchValue}
                    disabled={isPlaying || currentOrderedNodes.length === 0}
                    className="bg-slate-800 hover:bg-slate-900 text-white font-semibold px-4.5 py-2.5 text-[11px] rounded-lg h-9 self-end flex items-center gap-1 shadow-sm disabled:opacity-40"
                  >
                    Run Search
                  </button>
                </div>

                {/* Reverse List and resets */}
                <div className="flex items-end gap-1.5 justify-end">
                  <button
                    onClick={handleReverseList}
                    disabled={isPlaying || currentOrderedNodes.length < 2}
                    className="bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-bold py-2.5 px-4 text-xs rounded-lg flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-40"
                  >
                    <RefreshCw className="w-4 h-4" /> Reverse Sequence
                  </button>
                  <button
                    onClick={resetToDefaultList}
                    disabled={isPlaying}
                    className="bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold py-2.5 px-3 text-xs rounded-lg flex items-center gap-1 shadow-sm transition-all disabled:opacity-40"
                    title="Restore standard node elements"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset List
                  </button>
                </div>

              </div>

            </div>
          </div>

        </div>

        {/* RIGHT SIDEBAR: CODE VIEW, LAB EXERCISES, COMPLEXITY, QUIZ (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col space-y-6">
          
          {/* LAB COMPANION CARD WRAP */}
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden flex flex-col min-h-[500px]">
            
            {/* LAB NOTEBOOK TABS BAR */}
            <div className="bg-slate-50 border-b border-slate-200 p-1 flex">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider px-3.5 py-2.5 font-mono">
                LAB DATA & CODE
              </span>
            </div>

            {/* TAB CONTENT PANEL */}
            <div className="p-5 flex-grow flex flex-col justify-between">
              
              {/* INTERACTIVE SIMULATOR / CODE HIGHLIGHTS TAB (DEFAULT) */}
              {activeTab === 'simulator' && (
                <div className="space-y-4 flex-grow flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono text-indigo-700 mb-2">
                      {activePseudocode.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mb-4">C++ Compiler/Pointer notation tracing lines for active operation.</p>
                    
                    {/* CODING CORE CONTEXT */}
                    <div className="bg-slate-950 rounded-xl p-4 overflow-x-auto border border-slate-900 font-mono text-[11px] leading-relaxed text-slate-300">
                      {activePseudocode.lines.map((line, idx) => {
                        const isHighlighted = activeStep?.codeLines.includes(idx);
                        return (
                          <div 
                            key={idx} 
                            className={`px-2 py-0.5 rounded transition-colors duration-200 flex items-start ${
                              isHighlighted 
                                ? 'bg-indigo-900/60 text-indigo-200 border-l-2 border-indigo-500 font-semibold' 
                                : ''
                            }`}
                          >
                            <span className="w-5 text-slate-600 select-none text-[10px] text-right mr-3.5">{idx + 1}</span>
                            <pre className="whitespace-pre">{line}</pre>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 mt-4">
                    <span className="text-[10px] font-bold text-slate-500 uppercase font-mono block mb-1">Compiler Pointer Insight</span>
                    <p className="text-[11px] text-slate-600 leading-normal font-medium">
                      In memory structures, pointer arrows like <code className="bg-slate-200 px-1 rounded text-indigo-700 font-mono font-bold">-&gt;</code> represent accessing member pointer variables from memory slots. Double linkages allow backward lookups without full head re-scans.
                    </p>
                  </div>
                </div>
              )}

              {/* LAB EXERCISES CHALLENGES TAB */}
              {activeTab === 'tasks' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border border-indigo-100">
                      Exercise Notebook
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Task {LAB_EXERCISES.findIndex(e => e.id === activeExerciseId) + 1} of {LAB_EXERCISES.length}
                    </span>
                  </div>

                  {/* SELECT EXERCISE SELECTOR */}
                  <select
                    value={activeExerciseId}
                    onChange={(e) => {
                      setActiveExerciseId(e.target.value);
                      setExercisePassed(false);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-800"
                  >
                    {LAB_EXERCISES.map(ex => (
                      <option key={ex.id} value={ex.id}>{ex.title}</option>
                    ))}
                  </select>

                  {/* ACTIVE EXERCISE DETAILED BLOCK */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                    <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono">{activeTask.title}</h5>
                    <p className="text-[11px] text-slate-600 leading-relaxed font-medium">{activeTask.description}</p>
                    
                    <div className="pt-2 border-t border-slate-200 text-[11px] space-y-1.5">
                      <div>
                        <span className="font-semibold text-slate-500 block">Target Memory Sequence:</span>
                        <code className="bg-slate-200 px-2 py-0.5 rounded text-indigo-700 font-mono font-bold inline-block mt-0.5">
                          [{activeTask.targetNodes.join(' → ')}]
                        </code>
                      </div>
                      <div className="pt-1">
                        <span className="font-semibold text-slate-500 block">Current Memory Sequence:</span>
                        <code className={`px-2 py-0.5 rounded font-mono font-bold inline-block mt-0.5 ${
                          JSON.stringify(getOrderedNodes().map(n => n.value)) === JSON.stringify(activeTask.targetNodes)
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          [{getOrderedNodes().map(n => n.value).join(' → ') || 'Empty'}]
                        </code>
                      </div>
                    </div>

                    <div className="bg-indigo-50/50 p-2.5 rounded border border-indigo-100/55 text-[10px] text-indigo-900 leading-relaxed">
                      <strong>💡 Lab Hint:</strong> {activeTask.hint}
                    </div>
                  </div>

                  {/* SUBMIT BUTTON */}
                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={handleResetTask}
                      className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Set Initial Sequence
                    </button>
                    <button
                      onClick={handleVerifyExercise}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <Award className="w-3.5 h-3.5" /> Verify Sequence
                    </button>
                  </div>

                  {/* CELEBRATION SUCCESS BANNER */}
                  {exercisePassed && (
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-emerald-50 border-2 border-emerald-300 text-emerald-800 p-4 rounded-xl text-center space-y-1.5 animate-bounce mt-4 shadow"
                    >
                      <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                      <h4 className="font-extrabold text-xs uppercase tracking-wider font-mono">LAB TASK VERIFIED SUCCESSFUL</h4>
                      <p className="text-[10px] leading-relaxed font-semibold">
                        Outstanding! Pointers correctly sequenced and structured according to lab specifications.
                      </p>
                    </motion.div>
                  )}
                </div>
              )}

              {/* COMPLEXITY REFERENCE TABLE AND MEMORY MATRIX */}
              {activeTab === 'complexity' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono text-indigo-700 mb-2">
                      Time & Space Complexity
                    </h4>
                    <p className="text-[11px] text-slate-500 mb-3">Theoretical O-notation complexities for the current variant: <strong className="capitalize text-slate-800">{listType}</strong></p>

                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono text-[10px]">
                            <th className="p-2.5 font-bold">Operation</th>
                            <th className="p-2.5 font-bold">Time</th>
                            <th className="p-2.5 font-bold">Space</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {COMPLEXITIES[listType].map((c, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                              <td className="p-2.5 font-semibold text-slate-800">{c.operation}</td>
                              <td className={`p-2.5 font-mono font-bold ${
                                c.time.includes('1') ? 'text-emerald-600' : 'text-amber-600'
                              }`}>{c.time}</td>
                              <td className="p-2.5 font-mono text-slate-500">{c.space}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* RAW PHYSICAL REGISTER TABLE (LAB MEMORY MAP) */}
                  <div className="pt-2">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono text-indigo-700 mb-2 flex items-center gap-1">
                      <Binary className="w-4 h-4 text-indigo-600" />
                      Physical Heap Memory Map
                    </h4>
                    <p className="text-[11px] text-slate-500 mb-3">Linked list nodes reside in non-contiguous, scattered heap slots. View raw linkages:</p>

                    <div className="bg-slate-900 rounded-xl p-3 border border-slate-800 max-h-56 overflow-y-auto">
                      <table className="w-full text-left font-mono text-[9px] text-slate-300">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-500 pb-1.5 uppercase tracking-wider">
                            <th className="py-1">Address</th>
                            <th className="py-1 text-center">Value</th>
                            <th className="py-1 text-right">Pointer Links</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850">
                          {currentRenderNodes.map(node => {
                            const nextNode = currentRenderNext[node.id] ? currentRenderNodes.find(n => n.id === currentRenderNext[node.id]) : null;
                            const prevNode = currentRenderPrev[node.id] ? currentRenderNodes.find(n => n.id === currentRenderPrev[node.id]) : null;

                            return (
                              <tr key={node.id} className="hover:bg-slate-850">
                                <td className="py-1.5 text-emerald-400 font-semibold">{node.address}</td>
                                <td className="py-1.5 text-center font-bold text-white">{node.value}</td>
                                <td className="py-1.5 text-right text-slate-400">
                                  {listType === 'doubly' && (
                                    <span className="text-indigo-400">P:{prevNode?.address || '0000'} | </span>
                                  )}
                                  <span className="text-emerald-400">N:{nextNode?.address || (listType === 'circular' ? currentRenderNodes.find(n => n.id === currentRenderHead)?.address || '0000' : '0000')}</span>
                                </td>
                              </tr>
                            );
                          })}
                          {currentRenderNodes.length === 0 && (
                            <tr>
                              <td colSpan={3} className="text-center py-4 text-slate-600">No active memory nodes found.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* EDUCATIONAL QUIZ TAB */}
              {activeTab === 'quiz' && (
                <div className="space-y-4 flex-grow flex flex-col justify-between">
                  {/* Active question */}
                  {!quizCompleted ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1 font-mono">
                          <QuizIcon className="w-3.5 h-3.5 text-indigo-600" />
                          LAB SELF-ASSESSMENT
                        </span>
                        <span className="text-xs text-slate-500 font-mono font-bold">
                          {quizIndex + 1} / {QUIZ_QUESTIONS.length}
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        <h4 className="font-bold text-slate-900 text-sm leading-snug">
                          {activeQuizQuestion.question}
                        </h4>

                        {/* Options Buttons */}
                        <div className="space-y-2">
                          {activeQuizQuestion.options.map((option, oidx) => {
                            let optionStyle = 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700';
                            
                            if (quizAnswered) {
                              if (oidx === activeQuizQuestion.correctAnswer) {
                                optionStyle = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                              } else if (oidx === quizSelectedOption) {
                                optionStyle = 'bg-rose-50 border-rose-300 text-rose-950';
                              } else {
                                optionStyle = 'bg-white border-slate-200 text-slate-400 opacity-60';
                              }
                            }

                            return (
                              <button
                                key={oidx}
                                disabled={quizAnswered}
                                onClick={() => handleQuizAnswerSubmit(oidx)}
                                className={`w-full text-left p-3 border rounded-xl text-xs transition-all flex items-start gap-2.5 leading-relaxed ${optionStyle}`}
                              >
                                <span className="bg-slate-100 border border-slate-200 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase font-mono mt-0.5 shrink-0">
                                  {String.fromCharCode(65 + oidx)}
                                </span>
                                <span>{option}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* QUIZ NATURAL LANGUAGE EXPLANATION BOX */}
                      {quizAnswered && (
                        <div className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1.5 animate-in slide-in-from-top-1 duration-200 ${
                          quizSelectedOption === activeQuizQuestion.correctAnswer
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}>
                          <div className="flex items-center gap-1.5">
                            {quizSelectedOption === activeQuizQuestion.correctAnswer ? (
                              <span className="bg-emerald-600 text-white rounded-full p-0.5 inline-block"><Check className="w-3 h-3" /></span>
                            ) : (
                              <span className="bg-rose-600 text-white rounded-full p-0.5 inline-block"><X className="w-3 h-3" /></span>
                            )}
                            <strong className="font-bold text-xs uppercase tracking-wide font-mono">
                              {quizSelectedOption === activeQuizQuestion.correctAnswer ? 'Correct!' : 'Incorrect'}
                            </strong>
                          </div>
                          <p className="font-medium">{activeQuizQuestion.explanation}</p>
                        </div>
                      )}

                      {/* FORWARD ACTION TRIGGER */}
                      {quizAnswered && (
                        <button
                          onClick={handleNextQuestion}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1"
                        >
                          {quizIndex === QUIZ_QUESTIONS.length - 1 ? 'Finish Assessment' : 'Next Question'}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ) : (
                    // Quiz Complete / Results
                    <div className="text-center py-8 space-y-4">
                      <div className="bg-indigo-50 text-indigo-700 w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow border border-indigo-100">
                        <Award className="w-8 h-8 text-indigo-600" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-bold text-slate-900 text-lg">Lab Quiz Completed!</h4>
                        <p className="text-xs text-slate-500 font-semibold font-mono">LAB RECORD REGISTERED</p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-xs mx-auto">
                        <span className="text-slate-400 font-mono text-[10px] uppercase block mb-1">Final Score:</span>
                        <div className="text-3xl font-extrabold text-slate-900 font-mono">
                          {quizScore} <span className="text-slate-400 text-lg">/ {QUIZ_QUESTIONS.length}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-2 font-medium">
                          {quizScore >= 4 ? '🎉 Exemplary Performance! Full theoretical marks.' : '📚 Review the Complexity Reference panel and retry to master linked list pointers mechanics.'}
                        </p>
                      </div>

                      <button
                        onClick={handleRestartQuiz}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs shadow transition-all inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-4 h-4" /> Restart Lab Assessment
                      </button>
                    </div>
                  )}

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-[10px] text-slate-500 font-mono text-center">
                    Laboratory manual compliance testing verified automatically on save.
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>

      </main>

      {/* FOOTER BAR */}
      <footer className="bg-white border-t border-slate-200 px-6 py-4 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 font-mono mt-auto shadow-sm">
        <div className="flex items-center gap-1">
          <span>Linked List Lab Simulator version 2.4.0</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-400 hover:text-slate-900">Complies with standard University DS Syllabus Guidelines</span>
        </div>
        <div className="mt-2 md:mt-0 flex gap-4">
          <span className="font-semibold text-slate-500">Status: Fully Operational</span>
        </div>
      </footer>

    </div>
  );
}
