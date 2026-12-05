# ECC evidence tracker

The tracker records what was claimed, what was shown, and which cryptographic guarantees are affected.

## Language

**Break claim**:
A public assertion that an attack weakens or defeats a named ECC primitive or parameter set.

**Obituary**:
A dated, attributable assertion of an existing practical break of deployed ECC without evidence that establishes it. A hoax counts only if independent sources treated it as a real finding.

**Rumor**:
A report of an attack claim that the speaker leaves unconfirmed or whose original claimant is unknown.

**Practical break**:
An independently verified attack that defeats an intended security property for ordinary keys or sessions at deployed parameters under the scheme’s normal threat model. The attack must be feasible for a stated attacker.

**Scoped attack**:
An independently verified attack made feasible by a cryptanalytic weakening at deployed parameters, with a consequence limited to a stated subset of keys, targets, or realistic exposure conditions.

**Security-margin reduction**:
A verified improvement over the best applicable attack at deployed parameters that doesn't establish a feasible compromise.

**Challenge result**:
A documented solution of a specific benchmark instance; its scope is the instance and its attack conditions.

**Resource estimate**:
A model of what an attack would cost under stated assumptions, not a record of what was executed.
