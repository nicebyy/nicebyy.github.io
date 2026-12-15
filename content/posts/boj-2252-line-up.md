---
title: "[BOJ 2252] 줄 세우기 - Java / Kotlin (위상 정렬 Topological Sort)"
date: "2021-09-09"
category: "PS/BOJ"
tags: ["BOJ","위상정렬","그래프","큐","Java","Kotlin"]
summary: "키 비교 결과로 주어지는 학생 간 선후 관계(DAG)에서 진입차수가 0인 학생부터 큐에 넣고 순서대로 방문하여 전체 학생을 일렬로 줄 세우는 기본 위상 정렬 풀이"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 줄 세우기 (백준 2252번 / 골드 3) |
| **플랫폼 / 난이도** | 백준 (골드 3, 2252번) |
| **문제 링크** | [백준 2252번](https://www.acmicpc.net/problem/2252) |
| **제한 사항** | 시간 제한 2초, 메모리 제한 128MB |
| **입력 조건** | 학생 수 $N \le 32,000$, 키 비교 횟수 $M \le 100,000$ |
| **핵심 규칙** | 학생들의 키 비교 결과를 만족하도록 **학생들을 앞에서부터 줄을 세운 순서** 출력 |

---

## 2. 접근 아이디어: 위상 정렬 (Topological Sort)

- 학생 $A$가 $B$보다 앞에 서야 한다는 정보는 유향 간선 $A \to B$로 표현됩니다.
- 사이클이 없는 방향 그래프(DAG)에서 모든 간선의 선후 관계를 만족하는 일렬 배치를 찾는 전형적인 **위상 정렬** 문제입니다.
- 진입차수(in-degree)가 0인 학생들을 큐에 넣고 하나씩 꺼내며 연결된 간선을 제거하는 방식으로 해결합니다.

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
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());

        int n = Integer.parseInt(st.nextToken());
        int m = Integer.parseInt(st.nextToken());

        List<List<Integer>> adj = IntStream.rangeClosed(0, n)
                .mapToObj(i -> new ArrayList<Integer>())
                .collect(Collectors.toList());
        int[] inDegree = new int[n + 1];

        for (int i = 0; i < m; i++) {
            st = new StringTokenizer(br.readLine());
            int u = Integer.parseInt(st.nextToken());
            int v = Integer.parseInt(st.nextToken());
            adj.get(u).add(v);
            inDegree[v]++;
        }

        Deque<Integer> q = new ArrayDeque<>();
        IntStream.rangeClosed(1, n)
                .filter(i -> inDegree[i] == 0)
                .forEach(q::offer);

        List<Integer> order = new ArrayList<>(n);
        while (!q.isEmpty()) {
            int cur = q.poll();
            order.add(cur);

            for (int next : adj.get(cur)) {
                if (--inDegree[next] == 0) {
                    q.offer(next);
                }
            }
        }

        String result = order.stream()
                .map(String::valueOf)
                .collect(Collectors.joining(" "));
        System.out.println(result);
    }
}
```

### Kotlin

```kotlin
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.StringTokenizer

fun main() {
    val br = BufferedReader(InputStreamReader(System.`in`))
    val firstSt = StringTokenizer(br.readLine())
    val n = firstSt.nextToken().toInt()
    val m = firstSt.nextToken().toInt()

    val adj = List(n + 1) { mutableListOf<Int>() }
    val inDegree = IntArray(n + 1)

    repeat(m) {
        val st = StringTokenizer(br.readLine())
        val u = st.nextToken().toInt()
        val v = st.nextToken().toInt()
        adj[u].add(v)
        inDegree[v]++
    }

    val queue = ArrayDeque<Int>()
    for (i in 1..n) {
        if (inDegree[i] == 0) queue.addLast(i)
    }

    val result = mutableListOf<Int>()
    while (queue.isNotEmpty()) {
        val cur = queue.removeFirst()
        result.add(cur)

        for (next in adj[cur]) {
            if (--inDegree[next] == 0) {
                queue.addLast(next)
            }
        }
    }

    println(result.joinToString(" "))
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(V + E)$ — $N = 32,000, M = 100,000$에서 0.2초 이내 완료.
- **공간 복잡도**: $O(V + E)$ — 인접 리스트 및 진입차수 배열.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-2252-line-up/result.png)
