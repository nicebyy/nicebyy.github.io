---
title: "[BOJ 1753] 최단경로 - Java / Kotlin (단일 시작점 다익스트라 Dijkstra)"
date: "2021-09-01"
category: "PS/BOJ"
tags: ["BOJ","다익스트라","최단경로","그래프","Java","Kotlin"]
summary: "방향 그래프에서 주어진 시작점에서 다른 모든 정점으로의 최단 경로를 우선순위 큐 기반 다익스트라 알고리즘으로 O((V+E)log V)에 구하는 대표 풀이"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 최단경로 (백준 1753번 / 골드 4) |
| **플랫폼 / 난이도** | 백준 (골드 4, 1753번) |
| **문제 링크** | [백준 1753번](https://www.acmicpc.net/problem/1753) |
| **제한 사항** | 시간 제한 1초, 메모리 제한 256MB |
| **입력 조건** | 정점 수 $V \le 20,000$, 간선 수 $E \le 300,000$, 시작 정점 $K$ |
| **핵심 규칙** | 시작 정점 $K$에서 다른 모든 정점으로의 최단 경로 값을 각각 출력 (경로 없으면 `INF`) |

---

## 2. 접근 아이디어: 인접 리스트와 우선순위 큐 기반 다익스트라

### 정점과 간선 규모에 따른 구조 설계
- 정점 $V$가 최대 20,000이므로 2차원 인접 행렬(`int[20001][20001]`)을 생성하면 $400 \text{MB}$ 이상의 메모리가 필요해 메모리 초과가 발생합니다.
- 반드시 연결된 간선만 보관하는 **인접 리스트(`List<Edge>[]`)**를 사용해야 합니다.
- 우선순위 큐(Min-Heap)를 통해 가장 누적 거리가 짧은 정점부터 확장하며, 방문 여부 또는 `dist[cur] < curCost` 체크로 중복 탐색을 배제합니다.

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import java.util.StringTokenizer;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    static class Node {
        int to, weight;

        public Node(int to, int weight) {
            this.to = to;
            this.weight = weight;
        }
    }

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());

        int v = Integer.parseInt(st.nextToken());
        int e = Integer.parseInt(st.nextToken());
        int k = Integer.parseInt(br.readLine());

        List<List<Node>> graph = IntStream.rangeClosed(0, v)
                .mapToObj(i -> new ArrayList<Node>())
                .collect(Collectors.toList());

        for (int i = 0; i < e; i++) {
            st = new StringTokenizer(br.readLine());
            int u = Integer.parseInt(st.nextToken());
            int to = Integer.parseInt(st.nextToken());
            int w = Integer.parseInt(st.nextToken());
            graph.get(u).add(new Node(to, w));
        }

        int[] dist = new int[v + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;

        PriorityQueue<Node> pq = new PriorityQueue<>(Comparator.comparingInt(node -> node.weight));
        pq.offer(new Node(k, 0));

        while (!pq.isEmpty()) {
            Node cur = pq.poll();

            if (dist[cur.to] < cur.weight) continue;

            for (Node next : graph.get(cur.to)) {
                if (dist[next.to] > cur.weight + next.weight) {
                    dist[next.to] = cur.weight + next.weight;
                    pq.offer(new Node(next.to, dist[next.to]));
                }
            }
        }

        String result = IntStream.rangeClosed(1, v)
                .mapToObj(i -> dist[i] == Integer.MAX_VALUE ? "INF" : String.valueOf(dist[i]))
                .collect(Collectors.joining("\n"));

        System.out.println(result);
    }
}
```

### Kotlin

```kotlin
import java.util.PriorityQueue
import java.util.StringTokenizer

data class Node(val to: Int, val weight: Int)

fun main() {
    val br = System.`in`.bufferedReader()
    var st = StringTokenizer(br.readLine())
    val v = st.nextToken().toInt()
    val e = st.nextToken().toInt()
    val k = br.readLine().trim().toInt()

    val graph = List(v + 1) { mutableListOf<Node>() }
    repeat(e) {
        st = StringTokenizer(br.readLine())
        val u = st.nextToken().toInt()
        val to = st.nextToken().toInt()
        val w = st.nextToken().toInt()
        graph[u].add(Node(to, w))
    }

    val dist = IntArray(v + 1) { Int.MAX_VALUE }
    dist[k] = 0

    val pq = PriorityQueue(compareBy<Node> { it.weight })
    pq.offer(Node(k, 0))

    while (pq.isNotEmpty()) {
        val cur = pq.poll()
        if (dist[cur.to] < cur.weight) continue

        for (next in graph[cur.to]) {
            val nextDist = cur.weight + next.weight
            if (dist[next.to] > nextDist) {
                dist[next.to] = nextDist
                pq.offer(Node(next.to, nextDist))
            }
        }
    }

    val result = (1..v).joinToString("\n") {
        if (dist[it] == Int.MAX_VALUE) "INF" else dist[it].toString()
    }
    println(result)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(E \log V)$ — $300,000 \times \log_2(20,000) \approx 4.3 \times 10^6$ 연산으로 1초 이내 완료.
- **공간 복잡도**: $O(V + E)$ — $V$개의 정점 리스트와 $E$개의 간선 인접 리스트.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-1753-shortest-path/result.png)
