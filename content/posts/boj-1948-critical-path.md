---
title: "[BOJ 1948] 임계경로 - Java / Kotlin (위상 정렬 Topological Sort & 역추적 Backtracking)"
date: "2021-11-21"
category: "PS/BOJ"
tags: ["BOJ","위상 정렬","역추적","그래프","Java","Kotlin"]
summary: "모든 사람이 도착점에 도달하는 최장 소요 시간을 위상 정렬로 구한 뒤, 도착점부터 역방향 BFS/DFS로 1분도 쉬지 않고 달려야 하는 모든 도로(임계 간선)를 중복 없이 카운트"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 임계경로 (백준 1948번 / 플래티넘 5) |
| **플랫폼 / 난이도** | 백준 (플래티넘 5, 1948번) |
| **문제 링크** | [백준 1948번](https://www.acmicpc.net/problem/1948) |
| **제한 사항** | 시간 제한 2초, 메모리 제한 256MB |
| **입력 조건** | 도시 수 $n \le 10,000$, 도로 수 $m \le 100,000$, 시작 도시 $S$, 도착 도시 $E$ (모든 도로는 일방통행이며 사이클 없음 - DAG) |
| **핵심 출력** | 1) 모든 사람이 도착점에 도달하는 최장 소요 시간, 2) 1분도 쉬지 않고 달려야 하는 도로(임계 도로)의 총 개수 |

---

## 2. 접근 아이디어: 위상 정렬(Topological Sort) & 역방향 BFS 역추적

### 1단계: 최장 소요 시간 계산 (정방향 위상 정렬)
- 그래프에 사이클이 없으므로(DAG), 위상 정렬을 이용하여 각 도시 $v$에 도달하는 최장 시간 `maxDist[v]`를 구합니다:
  $$maxDist[v] = \max(maxDist[v], maxDist[u] + cost)$$

### 2단계: 1분도 쉬지 않고 달려야 하는 도로 개수 (역방향 역추적)
- 도착 도시 $E$부터 시작하여 **역방향 간선**을 타고 거슬러 올라가는 BFS를 수행합니다.
- 정점 $cur$에서 역방향 간선을 통해 이전 도시 $prev$로 갈 때,
  $$maxDist[cur] - cost == maxDist[prev]$$
  가 성립한다면, 해당 도로 $(prev \to cur)$는 **임계 경로에 포함되는 도로(임계 도로)**입니다.
- **⚠️ 중복 카운트 방지 주의점**:
  - 서로 다른 경로에서 동일한 도시를 재방문할 수 있습니다.
  - 도시 방문 여부(`visited[node]`)를 관리하여 이미 방문한 도시의 역방향 간선들을 중복으로 큐에 넣지 않도록 해야 도로 수가 중복 카운트되는 오류와 시간 초과를 방지할 수 있습니다.

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.StringTokenizer;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    static class Edge {
        final int to;
        final int cost;

        Edge(int to, int cost) {
            this.to = to;
            this.cost = cost;
        }
    }

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        int m = Integer.parseInt(br.readLine().trim());

        List<List<Edge>> forwardAdj = IntStream.rangeClosed(0, n)
                .mapToObj(i -> new ArrayList<Edge>())
                .collect(Collectors.toList());
        List<List<Edge>> backwardAdj = IntStream.rangeClosed(0, n)
                .mapToObj(i -> new ArrayList<Edge>())
                .collect(Collectors.toList());

        int[] inDegree = new int[n + 1];

        for (int i = 0; i < m; i++) {
            StringTokenizer st = new StringTokenizer(br.readLine());
            int u = Integer.parseInt(st.nextToken());
            int v = Integer.parseInt(st.nextToken());
            int cost = Integer.parseInt(st.nextToken());
            forwardAdj.get(u).add(new Edge(v, cost));
            backwardAdj.get(v).add(new Edge(u, cost)); // 역방향 간선 저장
            inDegree[v]++;
        }

        StringTokenizer st = new StringTokenizer(br.readLine());
        int start = Integer.parseInt(st.nextToken());
        int end = Integer.parseInt(st.nextToken());

        // 1. 정방향 위상 정렬로 최장 소요 시간 계산
        int[] maxDist = new int[n + 1];
        Deque<Integer> q = new ArrayDeque<>();
        q.offer(start);

        while (!q.isEmpty()) {
            int cur = q.poll();

            for (Edge e : forwardAdj.get(cur)) {
                if (maxDist[e.to] < maxDist[cur] + e.cost) {
                    maxDist[e.to] = maxDist[cur] + e.cost;
                }
                if (--inDegree[e.to] == 0) {
                    q.offer(e.to);
                }
            }
        }

        // 2. 도착점부터 역방향 BFS로 임계 간선 카운트
        int criticalEdgeCount = 0;
        boolean[] visited = new boolean[n + 1];
        Deque<Integer> reverseQ = new ArrayDeque<>();

        reverseQ.offer(end);
        visited[end] = true;

        while (!reverseQ.isEmpty()) {
            int cur = reverseQ.poll();

            for (Edge e : backwardAdj.get(cur)) {
                // 임계 경로 조건 만족 검사
                if (maxDist[cur] - e.cost == maxDist[e.to]) {
                    criticalEdgeCount++;
                    // 정점 중복 방문 방지
                    if (!visited[e.to]) {
                        visited[e.to] = true;
                        reverseQ.offer(e.to);
                    }
                }
            }
        }

        System.out.println(maxDist[end]);
        System.out.println(criticalEdgeCount);
    }
}
```

### Kotlin

```kotlin
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.StringTokenizer

data class Edge(val to: Int, val cost: Int)

fun main() {
    val br = BufferedReader(InputStreamReader(System.`in`))
    val n = br.readLine().trim().toInt()
    val m = br.readLine().trim().toInt()

    val forwardAdj = List(n + 1) { mutableListOf<Edge>() }
    val backwardAdj = List(n + 1) { mutableListOf<Edge>() }
    val inDegree = IntArray(n + 1)

    repeat(m) {
        val st = StringTokenizer(br.readLine())
        val u = st.nextToken().toInt()
        val v = st.nextToken().toInt()
        val cost = st.nextToken().toInt()
        forwardAdj[u].add(Edge(v, cost))
        backwardAdj[v].add(Edge(u, cost))
        inDegree[v]++
    }

    val st = StringTokenizer(br.readLine())
    val start = st.nextToken().toInt()
    val end = st.nextToken().toInt()

    val maxDist = IntArray(n + 1)
    val queue = ArrayDeque<Int>()
    queue.addLast(start)

    while (queue.isNotEmpty()) {
        val cur = queue.removeFirst()

        for (e in forwardAdj[cur]) {
            if (maxDist[e.to] < maxDist[cur] + e.cost) {
                maxDist[e.to] = maxDist[cur] + e.cost
            }
            if (--inDegree[e.to] == 0) {
                queue.addLast(e.to)
            }
        }
    }

    var criticalEdgeCount = 0
    val visited = BooleanArray(n + 1)
    val reverseQueue = ArrayDeque<Int>()
    reverseQueue.addLast(end)
    visited[end] = true

    while (reverseQueue.isNotEmpty()) {
        val cur = reverseQueue.removeFirst()

        for (e in backwardAdj[cur]) {
            if (maxDist[cur] - e.cost == maxDist[e.to]) {
                criticalEdgeCount++
                if (!visited[e.to]) {
                    visited[e.to] = true
                    reverseQueue.addLast(e.to)
                }
            }
        }
    }

    println(maxDist[end])
    println(criticalEdgeCount)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(V + E)$ — 정방향 위상 정렬 $O(V + E)$ + 역방향 BFS $O(V + E)$. $N \le 10,000, M \le 100,000$ 규모에서 0.3초 이내에 빠르게 통과.
- **공간 복잡도**: $O(V + E)$ — 정방향 및 역방향 인접 리스트 배열.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-1948-critical-path/result.png)
